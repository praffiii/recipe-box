# Recipe Box: design

Date: 2026-12-14
Status: approved by Praffi (2026-12-14), including the simplified recipe, the "add from photos" flow, the three features from the app comparison, and the screen design (see "Design")
Working name: `recipe-box` (rename freely)

## Intent

A private recipe box for Praffi's family. Family members save the recipes they cook, mostly typed in by hand, sometimes with photos. The usual moment of use: someone in the kitchen opens it on their phone, finds a family recipe in a few seconds, and reads it while cooking.

It is not a public product. A small group (under ~20 people) who trust each other share one collection.

## Goals

- Anyone on the family list signs in with Google and sees every recipe.
- Add, edit, and delete recipes quickly from a phone.
- A recipe is just a title, one recipe text, and optional photos. Only the title is required.
- Two ways to add a recipe: type it, or add it from photos (a handwritten card, notebook pages) and let AI read them into the title and recipe text for the person to check before saving.
- Find a recipe by searching its title and text, or by starring favorites so they sit at the top.
- Easy to read while cooking, for parents especially: big text, and the screen stays on while a recipe is open.
- Send a recipe to anyone on WhatsApp as a plain text message.
- Simple enough for parents: every added feature must be usable without explanation.
- Installable to the phone home screen (PWA manifest) so it feels like an app.
- Free to run at family scale, and it never sleeps or pauses.

## Non-goals (for now)

- Importing recipes from other websites. Rare, and people can paste the text by hand.
- Reading photos in the background, or saving AI-read text without a person checking it.
- Separate ingredients / steps / notes fields. Family recipes rarely follow that structure; one text box is simpler to type, read, and fill from photos.
- Tags, categories, or folders. Search plus favorites is enough at family scale.
- A separate "recipe is from" field (write it in the title, e.g. "Rendang Nenek").
- Printing, nutrition info, serving-size scaling, timers.
- Ticking off ingredients. It was tried in the design and dropped: the checkboxes made the recipe harder to read.
- "Last edited by". Only "added by" is shown.
- Comments, ratings, meal planning, shopping lists, serving-size scaling.
- Public pages, sharing links, per-person private recipes.
- Native iOS/Android apps.
- An admin UI for managing family members (Cloudflare's dashboard covers it).
- Working offline. Kitchens have signal; Praffi confirmed it's not needed.
- Full edit history. Accidental overwrites are rare in a family; deletes are covered by "Recently deleted".
- Server-side rendering. Everything is behind sign-in, so there is no SEO or public first paint to optimize.

## Anti-goals (failure even if it "works")

- A family recipe gets lost. Grandma's recipe disappearing is the worst outcome this app can have.
- Someone outside the family can see recipes or photos, including via a guessed or leaked photo URL.
- It's down or slow to wake up when someone opens it in the kitchen.
- Adding a recipe feels like filling in a form. If only a title is entered, it must still save.

## Constraints

- Runs entirely on Cloudflare.
- Free tier at family scale. Start on the Workers Free plan; move to Workers Paid ($5/month) only if a real limit is hit (e.g. the per-request CPU limit).
- Phone browser first; desktop is secondary.
- TypeScript, no `any`.
- Follow the patterns of Praffi's `job` project (`/Users/praffiramadhani/Developments/personal/job`), which already runs this exact shape: one Worker serving a Vite SPA plus an Effect API, D1, a private R2 bucket, Cloudflare Access, deployed with Alchemy.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | **Cloudflare all-in-one** | One platform, free, never sleeps; Praffi already runs this shape in `job`. |
| B | Next.js + Supabase (as in `AgentSnap`, `keuangan-ai`) | Fastest start, auth and storage built in. Supabase's free plan pauses a project after about a week of inactivity, which a family recipe app will hit: rejected. |
| — | Native mobile app | Large extra cost (app stores, builds) for no real gain over a home-screen web app: not considered. |

Within A, Praffi made four refinements:

- **TanStack Router only, not TanStack Start.** No SSR is needed behind a login, so a static SPA plus an API Worker is simpler.
- **Effect for the backend**, following `job`.
- **Cloudflare Access instead of Better Auth.** Better Auth was the first choice; Access was picked because it removes all sign-in code, auth tables, and session handling from the app, and `job` already has the token check. Trade-off accepted: the sign-in screen is Cloudflare's page, not a custom one.
- **Alchemy for infrastructure and deploys**, following `job`.

## Decided

**Stack**
- Frontend: React + TanStack Router, built with Vite as a static SPA.
- UI components: shadcn/ui with Base UI primitives (not Radix), chosen by Praffi. Components are copied into the repo and restyled freely. Cloudflare Kumo was considered and rejected: it is built for dense dashboards (12–16px text) and hard to restyle for a large-text, parent-friendly app.
- Icons: Phosphor (`@phosphor-icons/react`), chosen by Praffi.
- Styling: Tailwind CSS v4 via `@tailwindcss/vite` (as in `job`). Figma color tokens map 1:1 to `@theme` variables.
- Tooling: Bun as package manager and script runner (`bun install`, `bun run`), chosen by Praffi. The Worker itself still runs on Cloudflare's runtime (workerd), not Bun, so Worker tests run where the bindings exist (as `job` does with Vitest and the Cloudflare plugin, run through Bun).
- Backend: one Cloudflare Worker serving the SPA's static assets and `/api/*` (assets with SPA not-found handling, Worker runs first for `/api/*`, as in `job`).
- API: Effect (`effect/http-api`). The API is defined once in a shared module and the frontend calls it through `HttpApiClient`, so client and server share types end to end.
- Database: D1 via `@effect/sql-d1`.
- Photos: R2. The bucket is **private** (no public `r2.dev` URL); photos are only served through the authenticated API.
- Photo reading: Workers AI binding (`Workers.AI()` in Alchemy, as in `job`).
- Infrastructure and deploys: Alchemy (`alchemy.run.ts`), managing the Worker, D1, R2, and the Workers AI binding.

**Who can get in**
- Cloudflare Access in front of the Worker, with Google as the sign-in method, limited to a list of family emails.
- Praffi confirmed every family member, including older relatives, has a Google account, so no second sign-in method.
- The Worker verifies the Access token (`Cf-Access-Jwt-Assertion`) on every `/api/*` request and fails closed: missing config, missing header, or any verification error means no access. Reuse `job`'s `src/server/access.ts` approach.
- The signed-in email from the token identifies who added a recipe. There is no `user` table; the only per-person data is a `member` row holding the name the family sees (see "Where names come from" under "Design").

**What a recipe has**
- Title: required.
- Recipe text: one plain-text box, optional (ingredients, steps, and any notes, however the family writes them).
- Photos: optional, any number, ordered (recipe pages or the finished dish).
- Added by / added at: automatic (email + timestamp).

**What people can do**
- Anyone on the list can add, edit, or delete any recipe (family trust; Mom can fix a typo in someone else's copy of her recipe).
- Search by title and recipe text.

**Added after comparing similar apps (Praffi approved all three)**

A comparison with Recipe Keeper, Paprika, Cookpad, Reci, and others showed the core matches the paid apps (shared family collection, reading handwritten recipes, keeping the original photo). Their extra weight (web import, meal plans, shopping lists, folders) was left out on purpose. Three simple gaps were filled:

- **Easy to read while cooking.** Every recipe page shows big, readable text by default and keeps the screen on while it's open (Screen Wake Lock API, re-requested when the page becomes visible again). Where a phone refuses (e.g. battery saver), it fails silently and the text is still big. A "Mode masak" view was added later (see "Design").
- **Share to WhatsApp.** One button on the recipe page opens WhatsApp with the title and recipe text already filled in as a message; the person picks who to send it to. Text only, no link (a link would hit the family sign-in).
- **Favorites ⭐.** A star on each recipe. Starred recipes have their own "Favorit" tab on the home screen, so parents can tap instead of typing a search.

**Adding a recipe: two ways (Praffi's flow)**
- **Type it:** fill in the title and recipe text, optionally attach photos, save.
- **From photos:** pick one or more photos (e.g. both pages of a notebook recipe). AI reads them all and opens the same form already filled in: title and recipe text, with the photos attached.
- Either way, the person checks and fixes the form, then saves. Nothing AI-read is saved without that step.
- After saving, editing is always plain typing. Saved text is ordinary recipe text, so search covers it with no extra work.

**Recently deleted (protection against losing a recipe)**
- Deleting a recipe moves it, with its photos, to a "Recently deleted" area instead of erasing it (soft delete: `recipe.deleted_at`, `deleted_by`).
- Anyone can restore a recipe from there with one tap.
- Photo files in R2 are not removed when a recipe is deleted; they stay with the soft-deleted recipe.
- Deleted recipes are hidden from the list and search.
- D1 point-in-time restore (7 days on the free plan) remains a last-resort backstop only.

## Claude's calls (proposed, not decided by Praffi)

- **The family list and Google sign-in setup live in the Cloudflare dashboard**, not in code. Alchemy only looks up the Access application's audience tag (as `job` does for prod). Reasons: adding someone needs no redeploy, and family email addresses stay out of the repository.
- **Removing someone**: take their email off the Access policy and revoke their sessions in the Zero Trust dashboard. Without the revoke, their current sign-in keeps working until it expires.
- **Sign-in lasts about a month** (Access session duration), so family members rarely see the sign-in screen.
- **Two stages only: local dev and prod.** `job`'s per-PR preview stages are skipped for now (YAGNI). Local dev uses Alchemy's local simulators with an Access bypass that can only be set in dev, as in `job`. Prod resources are protected from removal.
- **Recently deleted keeps recipes until someone removes them for good.** No automatic purge (storage is tiny, and losing a recipe is the worst outcome). A "Delete forever" action there, with a confirm step, erases the recipe and its R2 photos.
- **Removing a single photo from a recipe** while editing erases it right away (it's part of an edit, not a recipe deletion).
- **Photos are shrunk on the phone before upload** (about 1600px on the long side, compressed), so uploads are quick on mobile data and storage stays tiny. The server also rejects files that are too big or aren't images.
- **The model for reading photos is a Workers AI vision model** (for example Gemma 4 or Kimi K2.6; pick from what's current). It stays on Cloudflare, and photos never leave it. How well it reads handwritten Indonesian is unknown, so **the first OCR task is testing 3 to 5 real family recipe photos**. If the results are poor, switch to a stronger model (e.g. Claude via the Anthropic API, a small cost per photo, plus an API key secret). Keep the model call behind one function so the swap stays small. Check Workers AI's current free daily allowance before relying on it.
- **The model returns two fields, title and text**, with the text written in the recipe text format (see "Design"), validated with Effect Schema. If the output doesn't parse, the raw reply goes into the text box with an empty title, rather than an error. If nothing readable is found (e.g. only a photo of the dish), the form opens with an empty text box and the photos attached.
- **Several photos are read in the order picked**, and their text is joined in that order. If the model takes only one image per call, read each photo separately and join the results.
- **Photos aren't stored until the recipe is saved.** The read request carries the shrunk photos directly; they go to R2 only on save, so abandoning the form leaves nothing behind.
- **Search is a simple text match** over title and recipe text. At a family's scale (hundreds of recipes at most) nothing fancier is needed.
- **Rough data model:**
  - `recipe`: id, title, text, created_by, created_at, deleted_at, deleted_by
  - `recipe_photo`: id, recipe_id, r2_key, position, created_at
  - `recipe_favorite`: recipe_id, email
  - `member`: email (primary key), name, created_at
- **Favorites are per person**, keyed by the signed-in email. Mom's favorites and Praffi's differ; a shared star would mean one person's starring reorders everyone's list.
- **WhatsApp sharing uses a `wa.me/?text=` link** rather than the phone's general share menu: one tap goes straight to WhatsApp, which is simpler for parents than picking an app from a list.

## Left to the builder

- Exact routes, component structure, and API endpoint shapes.
- Migration files (plain SQL in `migrations/`, applied by Alchemy, as in `job`).
- Data fetching on the client (`HttpApiClient` directly, or wrapped in TanStack Query).
- PWA manifest and icons.
- Lint, test, and typecheck setup, following `job`.

## Design (approved by Praffi, 2026-12-14)

Figma: https://www.figma.com/design/urzaH4YQhtGEMvkkCA6haX ("Resep Keluarga – Design Direction"). The "Screens · A + B + D" section is the source of truth; the "Components" section holds the reusable parts and the color tokens.

**Look**
- UI language: Bahasa Indonesia only.
- Bold, photo-first, in the spirit of Linear and Cloudflare: a soft violet glow, violet accent (`#786EFF` / `#5E6AD2`), WhatsApp green only for sharing, amber (`#FFC53D`) for favorites and for words the AI is unsure about.
- **Dark and light themes** (light added at Praffi's request). The app follows the phone's setting (`prefers-color-scheme`); there is no toggle in the app. Dark uses a near-black background (`#08090A`), light a soft off-white (`#F6F6F8`) with white cards.
- Colors are Figma variables in the "Tokens" collection with a Dark and a Light mode (`bg`, `surface`, `surface-2`, `border`, `ink`, `text/*`, `accent/*`, `danger/*`, `warning/*`). In code they become CSS variables that switch under `prefers-color-scheme: light`. Translucent tints are `ink` or an accent at a lower opacity, so they flip with the theme.
- Photo-first screens stay dark in both themes, like a photo viewer: Hari ini (1), Mode masak (3b), Catatan asli (3c), and the glass buttons over the recipe photo. On the light recipe page, the photo fades into the light background instead of black.
- Figma has two copies of the screens: "Screens · Dark" and "Screens · Light". The light copy is the dark one with the Light mode applied, plus a few manual fixes (gradients can't use variables). When a screen changes, change the dark one and re-copy it.
- Buttons follow Cloudflare's Kumo geometry (8–10px radius, 1px border, a slight vertical gradient on main buttons). Floating controls over photos are round see-through "glass" buttons.
- Inter for all text. Recipe text is at least 21px; titles 30–40px. Every tap target is at least 44px.

**Screens**

| # | Screen | Notes |
|---|---|---|
| 0 | Mau dipanggil apa? | First visit only, before anything else: one name field filled with the Google first name, a "Nanti tampil begini" preview (greeting and "Ditulis …" byline), "Simpan". Reopened by tapping the greeting on Hari ini, then with "Batal". |
| 1 | Hari ini (feed) | Full-screen photo of one recipe, greeting by name ("Selamat sore, Mama"), the "Resep hari ini" label, side buttons Favorit and Kirim. Tabs: Hari ini / Favorit / Semua (underline style). |
| 2 | Semua resep | Photo grid. Recipes without a photo show a monogram tile. Search box at the top. A "Baru dihapus" link sits at the end of the list. |
| 3 | Halaman resep | Big photo fading into black, title over it; glass buttons Back, Ubah, Favorit; "Layar tetap nyala" label; one "Catatan asli" row; the recipe text; bottom bar with "Mulai masak" and a WhatsApp button. |
| 3b | Mode masak | Instagram-Stories style: progress bars on top, one block of the recipe per screen in very large text, the action ("Aduk") huge, "Kembali" / "Lanjut" buttons and tap-right-to-continue. Screen stays on. |
| 3c | Catatan asli | Full-screen viewer for the original photos: swipe between photos, pinch to zoom, "1 / 2" counter, ✕ returns to the same scroll position. |
| 4 | Membaca foto | The photo being read with boxes over recognised words and a scan beam, a progress bar per photo, and the text appearing live as it is read. |
| 5 | Ubah resep | Judul, one auto-growing Resep text box with light colouring (see below), photos with remove buttons and "Tambah", "Hapus resep" at the bottom, sticky "Simpan". |
| 6 | Cek hasil foto | Same form as 5, opened after "Dari foto": a note at the top, unsure words highlighted amber, no "Hapus resep". |
| 7 | Tambah resep | Bottom sheet from the ＋ button: "Dari foto" (marked "Paling cepat") or "Ketik sendiri". |
| 7a | Foto resep | After "Dari foto" and the phone's own camera/gallery picker: the picked photos in reading order (numbered, removable, drag to reorder), "Tambah halaman" for the next page, sticky "Baca resep · N foto" which opens screen 4. |
| 7b | Resep baru | After "Ketik sendiri": the screen 5 form, empty, with example text as placeholders and no "Hapus resep". With no photos yet, Foto shows one full-width "Tambah foto" card (same style as "Tambah halaman" in 7a); once photos are added it becomes the thumbnail row from screen 5. |
| 8 | Cari | Search with results showing a thumbnail, the title, and the matching snippet with the search word highlighted. |
| 9 | Baru dihapus | Deleted recipes with "Kembalikan" and "Hapus" (forever). |
| 10 | Yakin mau hapus? | Confirm sheet before deleting. The "delete forever" version says it cannot be undone. |
| 11a–d | Empty and error states | No recipes yet, search found nothing, photo not readable ("Foto ulang" / "Ketik sendiri saja"), no internet ("Coba lagi"). |

Sign-in has no screen of ours: Cloudflare Access shows its Google sign-in page.

**Desktop.** The same app, one codebase: at 1024px and wider the layout switches; below that it is the phone layout. Figma: sections "Desktop · Dark" and "Desktop · Light" (1440px frames).

| # | Screen | Desktop differences |
|---|---|---|
| D1 | Beranda | Top bar replaces the bottom nav: logo, search box, "Tambah resep" button, avatar. Under the greeting, "Resep hari ini" is a wide photo banner (Lihat resep, Favorit, Kirim). Below it, Favorit / Semua resep tabs and a 4-column recipe grid; "Baru dihapus" link at the end. Searching filters this grid in place (no separate search screen). |
| D2 | Halaman resep | Two columns: photo and the "Catatan asli" thumbnails on the left; title, byline, actions (Mulai masak, Kirim ke WhatsApp, Ubah, Favorit) and the recipe text on the right, kept to about 580px wide so lines stay readable. |
| D3 | Mode masak | Full screen, always dark, very large text. Keyboard: → or space for next, ← for back, Esc to leave. |
| D4 | Cek hasil foto | The original photo on the left, the form on the right, so the text can be checked against the handwriting without switching screens. "Batal" and "Simpan" sit in the top bar. Ubah resep uses the same layout (without the AI note, with "Hapus resep" at the bottom). |
| D5 | Tambah resep | A centered dialog instead of a bottom sheet. "Dari foto" opens the computer's file picker; photos can also be dragged onto the dialog. |
| D6 | Mau dipanggil apa? | Screen 0 as a centered dialog over Beranda. Reopened from the avatar menu ("Ganti nama panggilan"). |

The other screens keep their phone layout inside a centered column about 640px wide: Baru dihapus, the empty and error states, and the delete confirmation (shown as a dialog). The "Foto resep" step (7a) becomes a row of photo cards in the same dialog.

**Recipe text format.** The data stays one text field. The AI writes recipes from photos in this format; people typing by hand may follow it or ignore it. The recipe page, Mode masak, and the edit box all read it the same way:

1. A line ending in `:` is a heading.
2. A line starting with `- ` (or `• `) is a list line.
3. A line starting with `1. ` or `1) ` is a numbered step.
4. A line starting with `→` is an action for the lines above it. This is how the handwritten brackets are kept (`} aduk` becomes `→ aduk` under the bracketed lines).
5. A blank line starts a new block. In Mode masak, each block is one screen.
6. `*bold*` shows bold (WhatsApp style), and `[?word]` marks a word the AI is unsure about.
7. Anything else shows exactly as written, line breaks kept. The page never guesses what is an ingredient and what is a step, never counts, and never bolds amounts ("sejumput garam" and "20 gr / 2 sdm" must survive untouched).

The AI is told to: keep the family's words, abbreviations, and measures as written; turn brackets into `→` lines; keep sub-recipe headings ("Bahan lapisan hijau:"); never invent missing steps; ignore phone-screen chrome in photos (clock, names, notebook "No./Date"); and repair words cut off at the photo edge, marking them `[?word]`.

**Unsure words.** `[?word]` shows amber only on the check screen (6). Saving removes the markers and keeps the word, because the person has checked the text. The recipe page never shows amber.

**Recipe page rendering.** List lines show with a small dot. A block whose last line is `→ action` gets a violet line down its left side with the action under it, like the bracket in the handwriting. Headings are bold and get extra space above them. There are no checkboxes and no ingredient counts.

**Edit box colouring.** The Resep box on screens 5 and 6 colours headings, `→` lines, and `[?word]` while typing. A plain `<textarea>` can't colour text, so a layer behind it draws the same text with colours and the textarea's own text is transparent (caret still visible). If that proves fiddly on phones, drop the colouring and keep only the amber `[?word]` hint above the box.

**Mode masak.** Opened from "Mulai masak" on the recipe page. Splits the text into blocks at blank lines (headings stay with their block), shows one block per screen, keeps the screen on, and ✕ goes back to the recipe page. A recipe with no blank lines is one screen, which is fine.

**Claude's calls in the design (all approved by Praffi)**
- **Resep hari ini** (approved by Praffi, including the Jakarta-date pick): one recipe per day, picked from the date in Asia/Jakarta time, so the whole family sees the same recipe that day. Recipes with photos first; with no recipes, screen 11a shows instead.
- **Greeting** (approved by Praffi): "Selamat pagi / siang / sore / malam" from the phone's clock, then the person's name.
- **Where names come from** (Praffi chose family nicknames): each person picks the name the family sees, once.
  - On the first visit, `GET /api/me` returns no name, so the app shows screen 0 before anything else. The field is filled with the Google first name, taken from Access's `/cdn-cgi/access/get-identity` (same origin, called by the browser; the Access token itself only carries the email). If that call fails, the part of the email before `@` is used. Tapping "Simpan" without changes keeps that name.
  - Saving writes `member` (email from the verified token, name trimmed, 1 to 30 characters). The greeting and every "Ditulis …" byline read the name from `member`, joined on `recipe.created_by`, so a new name shows on old recipes too. A recipe whose author has no `member` row shows the email part before `@`.
  - One name per person, seen by everyone ("Mama" for Praffi is "Oma" for a grandchild; the family picks one, e.g. "Mama Siti"). Per-viewer names are left out on purpose.
  - Changing it later: tap the greeting on Hari ini (phone) or the avatar menu (desktop), which opens the same screen with "Batal".
- **Baru dihapus** (approved by Praffi) is reached from a link at the bottom of the Semua tab, not from the main navigation, because it is rarely needed.

## One-time setup (Praffi, in the Cloudflare dashboard)

- Add Google as an identity provider in Zero Trust (needs a Google OAuth client).
- Create the Access application for the Worker's hostname with an allow policy listing the family emails, and set the session duration.

## What to verify before shipping

- A request without a valid Access token gets no data from `/api/*`, including photos, even with the exact photo URL.
- A Google account not on the list cannot get in; after removing an email and revoking its sessions, that person is cut off.
- A recipe with only a title saves; one with text and several photos saves and reads back correctly.
- Edit and delete work for any family member. A deleted recipe disappears from list and search, shows in Recently deleted, and restores fully (text and photos). "Delete forever" asks for confirmation and removes the R2 photos.
- Uploading a large phone photo works on a mobile connection and stays small in R2.
- "From photos" on real family recipe photos (handwritten and printed, one and several pages) fills the form with usable text in page order; nothing is saved or stored in R2 until the person saves; an unparseable model reply lands in the text box instead of erroring.
- On a real phone, the screen stays on while a recipe page is open (and again after switching apps and back); text is comfortably readable at arm's length.
- "Share to WhatsApp" opens WhatsApp with the full title and text, including Indonesian characters and line breaks, intact.
- Starring a recipe puts it in that person's Favorit tab only; unstarring removes it; deleted recipes don't appear in favorites.
- The dev-only Access bypass cannot be turned on in prod.
- The recipe text format renders the two real recipes (Lumpur Kentang, Lumpur Surga) with nothing lost: every word, measure, and abbreviation from the photo is on the page; brackets show as `→` actions; nothing is bolded or counted that the text didn't mark.
- Text that ignores the format (typed by hand, no headings, no blank lines) shows exactly as typed.
- `[?word]` shows amber on the check screen, and the saved recipe contains the word without the marker.
- Mode masak shows one block per screen in order, "Lanjut" and tap-right move forward, "Kembali" moves back, and the screen stays on.
- Catatan asli opens the original photos full screen, pinch-zoom works, and closing returns to the same place on the recipe page.
- Two family members see the same "Resep hari ini" on the same day, and it changes the next day.
- Switching the phone between dark and light mode switches the app with no reload, every screen stays readable in both, and the photo-first screens stay dark.
- On a desktop browser (1024px and wider) the desktop layout shows; narrowing the window below 1024px switches to the phone layout without breaking anything. Mode masak works with the keyboard, and photos can be dragged into "Tambah resep".
- A new family member sees "Mau dipanggil apa?" once, filled with their Google first name; after saving "Mama" the greeting and the bylines on her existing recipes say "Mama"; changing it later updates them everywhere; an empty or very long name is refused.
- Live check on a real phone: sign in, add a recipe with a photo, find it again by search.
