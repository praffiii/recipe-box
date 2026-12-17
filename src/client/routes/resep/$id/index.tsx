import { CaretLeftIcon, CaretRightIcon, CookingPotIcon, PencilSimpleIcon, StarIcon, SunIcon, WhatsappLogoIcon } from "@phosphor-icons/react"
import { createFileRoute, Link, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { Effect } from "effect"
import type { Recipe } from "../../../../shared/api.ts"
import { photoUrl } from "../../../../shared/api.ts"
import { callApi } from "../../../api.ts"
import { Page } from "../../../components/Page.tsx"
import { RecipeText } from "../../../components/RecipeText.tsx"
import { RoundButton } from "../../../components/RoundButton.tsx"
import { StickyBar } from "../../../components/StickyBar.tsx"
import { buttonVariants } from "../../../components/ui/button.tsx"
import { formatDay, whatsappLink } from "../../../format.ts"
import { useFavorite } from "../../../lib/useFavorite.ts"
import { useDesktop } from "../../../lib/useMediaQuery.ts"
import { useWakeLock } from "../../../lib/useWakeLock.ts"

// Screen 3, Halaman resep: the first photo on top fading into the page, or "3 · Halaman resep (tanpa foto)".
export const Route = createFileRoute("/resep/$id/")({
  staticData: { topBar: true },
  loader: async ({ params: { id } }) => ({
    recipe: await callApi((client) =>
      client.recipes.get({ params: { id } }).pipe(Effect.catchTag("RecipeNotFound", () => Effect.succeed(null)))
    ),
    // Read once per load, not on every render.
    thisYear: new Date().getFullYear()
  }),
  component: RecipePage
})

const useBack = () => {
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  return () => (canGoBack ? router.history.back() : void navigate({ to: "/" }))
}

function RecipePage() {
  const { recipe, thisYear } = Route.useLoaderData()
  const back = useBack()

  if (recipe === null) {
    return (
      <Page className="flex flex-col gap-4 pb-32">
        <RoundButton overPhoto={false} aria-label="Kembali" onClick={back}>
          <CaretLeftIcon size={22} weight="bold" />
        </RoundButton>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-text-primary">Resep tidak ditemukan</h1>
        <p className="text-[17px] text-text-muted">Mungkin sudah dihapus.</p>
        <Link to="/" className={buttonVariants({ size: "xl", className: "mt-4" })}>
          Ke beranda
        </Link>
      </Page>
    )
  }
  return <RecipeView recipe={recipe} thisYear={thisYear} />
}

function RecipeView({ recipe, thisYear }: { readonly recipe: Recipe; readonly thisYear: number }) {
  const screenOn = useWakeLock()
  const back = useBack()
  const { favorite, toggle } = useFavorite(recipe)
  const navigate = useNavigate()
  const desktop = useDesktop()
  const photoId = recipe.photoIds[0]
  const overPhoto = photoId !== undefined && !desktop

  const topButtons = (
    <div className="flex items-center justify-between">
      <RoundButton overPhoto={overPhoto} aria-label="Kembali" onClick={back}>
        <CaretLeftIcon size={22} weight="bold" />
      </RoundButton>
      <div className="flex gap-2.5">
        <RoundButton overPhoto={overPhoto} aria-label="Ubah resep" onClick={() => void navigate({ to: "/resep/$id/ubah", params: { id: recipe.id } })}>
          <PencilSimpleIcon size={21} />
        </RoundButton>
        <RoundButton overPhoto={overPhoto} aria-label="Favorit" aria-pressed={favorite} onClick={toggle}>
          <StarIcon size={22} weight={favorite ? "fill" : "regular"} className={favorite ? "text-star" : undefined} />
        </RoundButton>
      </div>
    </div>
  )

  const heading = (
    <header className="flex flex-col gap-3">
      {screenOn && (
        <p className="flex w-fit items-center gap-1.5 rounded-md border border-ink/10 bg-ink/6 py-1 pr-2.5 pl-2 text-sm font-medium text-text-muted backdrop-blur-sm">
          <SunIcon size={16} />
          Layar tetap nyala
        </p>
      )}
      <h1 className="text-[40px] leading-11 font-bold lg:text-[52px] lg:leading-14 tracking-[-0.03em] break-words text-text-primary">{recipe.title}</h1>
      <p className="flex items-center gap-2.5 text-[17px] text-text-muted">
        <span
          aria-hidden
          className="flex size-7.5 shrink-0 items-center justify-center rounded-full bg-linear-to-b from-button-from to-button-to text-sm font-bold text-primary-foreground"
        >
          {recipe.author[0]?.toUpperCase()}
        </span>
        <span>
          Ditulis <span className="font-semibold text-text-primary">{recipe.author}</span> · {formatDay(recipe.createdAt, thisYear)}
        </span>
      </p>
    </header>
  )

  const body = (
    <>
      {recipe.photoIds.length > 0 && <OriginalPhotos recipe={recipe} />}
      {recipe.text === "" ? <p className="text-[17px] text-text-dim">Belum ada isi resep.</p> : <RecipeText text={recipe.text} />}
      <StickyBar>
        {recipe.text !== "" && (
          <Link to="/resep/$id/masak" params={{ id: recipe.id }} className={buttonVariants({ size: "xl", className: "flex-1" })}>
            <CookingPotIcon size={24} />
            Mulai masak
          </Link>
        )}
        <a
          href={whatsappLink(recipe)}
          target="_blank"
          rel="noreferrer"
          aria-label={recipe.text === "" ? undefined : "Kirim ke WhatsApp"}
          className="flex h-14.5 items-center justify-center gap-2.5 rounded-lg bg-whatsapp text-[19px] font-bold text-primary-foreground transition not-first:w-14.5 first:flex-1 hover:brightness-105"
        >
          <WhatsappLogoIcon size={26} weight="fill" />
          {recipe.text === "" && "Kirim ke WhatsApp"}
        </a>
      </StickyBar>
    </>
  )

  // D2: the photo and Catatan asli on the left, the recipe on the right, kept to about 580px so lines stay readable.
  if (desktop) {
    const text = (
      <div className="flex flex-col gap-6">
        {heading}
        <div className="flex flex-wrap gap-2.5 border-b pb-6">
          {recipe.text !== "" && (
            <Link to="/resep/$id/masak" params={{ id: recipe.id }} className={buttonVariants({ size: "lg", className: "h-11 px-4 text-[15px] font-semibold" })}>
              <CookingPotIcon size={20} />
              Mulai masak
            </Link>
          )}
          <a
            href={whatsappLink(recipe)}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center gap-2 rounded-lg bg-whatsapp px-4 text-[15px] font-semibold text-primary-foreground transition hover:brightness-105"
          >
            <WhatsappLogoIcon size={20} weight="fill" />
            Kirim ke WhatsApp
          </a>
          <Link
            to="/resep/$id/ubah"
            params={{ id: recipe.id }}
            className="flex h-11 items-center gap-2 rounded-lg border bg-surface px-4 text-[15px] font-semibold text-text-primary transition-colors hover:bg-surface-2"
          >
            <PencilSimpleIcon size={18} />
            Ubah
          </Link>
          <button
            type="button"
            aria-label="Favorit"
            aria-pressed={favorite}
            onClick={toggle}
            className="flex size-11 items-center justify-center rounded-lg border bg-surface text-text-primary transition-colors hover:bg-surface-2"
          >
            <StarIcon size={20} weight={favorite ? "fill" : "regular"} className={favorite ? "text-star" : undefined} />
          </button>
        </div>
        {recipe.text === "" ? <p className="text-[17px] text-text-dim">Belum ada isi resep.</p> : <RecipeText text={recipe.text} />}
      </div>
    )
    return (
      <main className="mx-auto max-w-300 px-10 pt-6 pb-20">
        <Link to="/semua" className="flex min-h-11 w-fit items-center gap-1.5 text-[15px] font-medium text-text-muted hover:text-text-primary">
          <CaretLeftIcon size={16} weight="bold" />
          Semua resep
        </Link>
        {photoId === undefined ? (
          <div className="mx-auto mt-4 max-w-145">{text}</div>
        ) : (
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,580px)] gap-16">
            <div className="sticky top-25 flex flex-col gap-4 self-start">
              <img src={photoUrl(photoId)} alt="" className="aspect-4/3 w-full rounded-2xl border object-cover" />
              <OriginalPhotos recipe={recipe} />
            </div>
            {text}
          </div>
        )}
      </main>
    )
  }

  if (photoId === undefined) {
    return (
      <Page className="flex flex-col gap-7 pb-32">
        <div className="-mb-3">{topButtons}</div>
        {heading}
        {body}
      </Page>
    )
  }

  return (
    <main className="relative mx-auto min-h-dvh max-w-160 pb-32">
      <div className="relative">
        <img src={photoUrl(photoId)} alt="" className="h-105 w-full object-cover" />
        {/* The photo fades into the page: black in dark mode, the light background in light mode. */}
        <div aria-hidden className="absolute inset-0 bg-linear-to-b from-bg/0 from-45% via-bg/70 via-75% to-bg" />
        <div className="absolute inset-x-5 top-[calc(env(safe-area-inset-top)+0.875rem)]">{topButtons}</div>
      </div>
      <div className="relative -mt-36 flex flex-col gap-7 px-5">
        {heading}
        {body}
      </div>
    </main>
  )
}

/** The "Catatan asli" row: the original photos, opened full screen (screen 3c). */
function OriginalPhotos({ recipe }: { readonly recipe: Recipe }) {
  return (
    <Link
      to="/resep/$id/foto"
      params={{ id: recipe.id }}
      className="flex items-center gap-3.5 rounded-xl border bg-surface p-3 pr-4 transition-colors outline-none hover:border-ink/16 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span aria-hidden className="relative h-14 w-16 shrink-0">
        {recipe.photoIds.slice(0, 2).toReversed().map((photoId, i, shown) => (
          <img
            key={photoId}
            src={photoUrl(photoId)}
            alt=""
            loading="lazy"
            className={`absolute top-0 h-14 w-11 rounded-sm border border-ink/10 object-cover shadow-md ${i === shown.length - 1 ? "left-0 -rotate-3" : "left-4 rotate-6"}`}
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[17px] font-semibold text-text-primary">Catatan asli {recipe.author}</span>
        <span className="text-[15px] text-text-muted">{recipe.photoIds.length} foto · ketuk untuk lihat</span>
      </span>
      <CaretRightIcon size={20} className="shrink-0 text-text-muted" />
    </Link>
  )
}
