import { StarIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"
import { BottomNav } from "../components/BottomNav.tsx"
import { DesktopHome } from "../components/DesktopHome.tsx"
import { EmptyState } from "../components/EmptyState.tsx"
import { HomeTabs } from "../components/HomeTabs.tsx"
import { Page } from "../components/Page.tsx"
import { RecipeTile } from "../components/RecipeTile.tsx"
import { loadHome } from "../home.ts"
import { useDesktop } from "../lib/useMediaQuery.ts"

// The Favorit tab: the signed-in person's starred recipes, so parents can tap instead of typing a search.
export const Route = createFileRoute("/favorit")({
  staticData: { topBar: true },
  loader: () => loadHome(),
  component: Favorites
})

function Favorites() {
  const { today, recipes: all } = Route.useLoaderData()
  const desktop = useDesktop()
  if (desktop) return <DesktopHome today={today} recipes={all} tab="favorit" />
  const recipes = all.filter((recipe) => recipe.favorite)
  return (
    <Page className="flex flex-col pb-32">
      <HomeTabs />
      {recipes.length === 0 ? (
        <div className="flex flex-1 items-center pb-24">
          <EmptyState
            icon={<StarIcon size={42} />}
            title="Belum ada favorit"
            body="Ketuk bintang di halaman resep. Resepnya nanti muncul di sini, jadi tidak perlu dicari lagi."
          />
        </div>
      ) : (
        <>
          <h1 className="mt-7 text-4xl leading-9.5 font-bold tracking-[-0.03em] text-text-primary">Favorit</h1>
          <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {recipes.map((recipe) => (
              <li key={recipe.id}>
                <RecipeTile recipe={recipe} />
              </li>
            ))}
          </ul>
        </>
      )}
      <BottomNav active="beranda" />
    </Page>
  )
}
