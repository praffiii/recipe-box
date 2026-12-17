# Resep Keluarga (recipe-box)

A private recipe box for one family: save the recipes you cook, find one in seconds in the kitchen, and read it while cooking. Phone first, in Bahasa Indonesia. Recipes can be typed or read from photos of handwritten notes.

The design and every decision behind it: [docs/specs/2026-12-14-recipe-box-design.md](docs/specs/2026-12-14-recipe-box-design.md).

## Stack

- React + TanStack Router SPA (Vite), Tailwind CSS v4, shadcn/ui on Base UI, Phosphor icons
- One Cloudflare Worker serving the app and `/api/*`, built with Effect (`effect/http-api`)
- D1 for data, a private R2 bucket for photos, Workers AI for reading photos
- Cloudflare Access (Google sign-in, a list of family emails) in front of everything
- Alchemy for infrastructure, Bun for tooling

## Develop

```sh
bun install
bun run dev        # local simulators, no Cloudflare login, Access bypassed
bun run typecheck
bun run lint
bun run test
```

`bun run dev` serves the app at http://localhost:1337 signed in as `dev@localhost`. In dev and tests, "Dari foto" returns a fixed sample reading (`AI_FAKE`) instead of calling Workers AI; only the prod Worker reads photos for real.
