import { MagnifyingGlassIcon, TrashIcon } from "@phosphor-icons/react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { BottomNav } from "../components/BottomNav.tsx"
import { DesktopHome } from "../components/DesktopHome.tsx"
import { HomeTabs } from "../components/HomeTabs.tsx"
import { NoRecipes } from "../components/NoRecipes.tsx"
import { Page } from "../components/Page.tsx"
import { RecipeTile } from "../components/RecipeTile.tsx"
import { loadHome } from "../home.ts"
import { useDesktop } from "../lib/useMediaQuery.ts"

// Screen 2, Semua resep: every recipe, newest first.
export const Route = createFileRoute("/semua")({
  staticData: { topBar: true },
  // `?q=` is the computer's top-bar search, which filters this grid in place.
  validateSearch: (search: { readonly q?: unknown }): { q?: string } => {
    const q = typeof search.q === "number" ? String(search.q) : search.q
    return typeof q === "string" && q.trim() !== "" ? { q } : {}
  },
  loaderDeps: ({ search: { q } }) => ({ q }),
  loader: ({ deps: { q } }) => loadHome(q),
  component: AllRecipes
})

function AllRecipes() {
  const { today, recipes } = Route.useLoaderData()
  const { q } = Route.useSearch()
  const desktop = useDesktop()
  if (desktop) return <DesktopHome today={today} recipes={recipes} tab="semua" q={q} />
  return (
    <Page className="flex flex-col pb-32">
      <HomeTabs />
      {recipes.length === 0 ? (
        <NoRecipes />
      ) : (
        <>
          <h1 className="mt-7 bg-linear-to-b from-text-primary from-30% to-text-muted bg-clip-text text-4xl leading-9.5 font-bold tracking-[-0.03em] text-transparent">
            Semua resep
            <br />
            keluarga
          </h1>
          {/* Looks like the search box; searching happens on Cari (screen 8). */}
          <Link
            to="/cari"
            className="mt-6 flex h-13.5 items-center gap-2.5 rounded-md border bg-surface-2 pl-4 text-[17px] text-text-muted shadow-xs inset-shadow-[0_1px_0_color-mix(in_oklab,var(--ink)_6%,transparent)] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <MagnifyingGlassIcon size={20} className="shrink-0" />
            Cari resep atau bahan
          </Link>
          <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {recipes.map((recipe) => (
              <li key={recipe.id}>
                <RecipeTile recipe={recipe} />
              </li>
            ))}
          </ul>
        </>
      )}
      {/* Rarely needed, so it lives at the end of the list, not in the main navigation. It shows even
          with no recipes left, so the last deleted one can still be brought back. */}
      <Link to="/baru-dihapus" className="mt-6 flex min-h-11 items-center gap-2 self-start text-[15px] font-medium text-text-muted hover:text-text-primary">
        <TrashIcon size={18} />
        Baru dihapus
      </Link>
      <BottomNav active="beranda" />
    </Page>
  )
}
