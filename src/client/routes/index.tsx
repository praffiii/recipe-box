import { CookingPotIcon, MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react"
import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router"
import { callApi } from "../api.ts"
import { BottomNav } from "../components/BottomNav.tsx"
import { EmptyState } from "../components/EmptyState.tsx"
import { Page } from "../components/Page.tsx"
import { RecipeTile } from "../components/RecipeTile.tsx"
import { buttonVariants } from "../components/ui/button.tsx"
import { displayName, greeting } from "../greeting.ts"

const root = getRouteApi("__root__")

// Screen 2, Semua resep. The Hari ini and Favorit tabs come with those features.
export const Route = createFileRoute("/")({
  loader: () => callApi((client) => client.recipes.list({ query: {} })),
  component: Home
})

function Home() {
  const { me, hour } = root.useLoaderData()
  const recipes = Route.useLoaderData()

  // Screen 11a: nothing here yet.
  if (recipes.length === 0) {
    return (
      <Page className="flex flex-col pb-32">
        <Greeting name={displayName(me)} hour={hour} />
        <div className="flex flex-1 items-center pb-24">
          <EmptyState icon={<CookingPotIcon size={42} />} title="Belum ada resep" body="Jadi yang pertama! Ketik resep keluarga, nanti bisa ditambah foto.">
            <Link to="/resep/baru" className={buttonVariants({ size: "xl", className: "text-lg" })}>
              <PlusIcon weight="bold" />
              Tambah resep
            </Link>
          </EmptyState>
        </div>
        <BottomNav active="beranda" />
      </Page>
    )
  }

  return (
    <Page className="flex flex-col pb-32">
      <Greeting name={displayName(me)} hour={hour} />
      <h1 className="mt-6 bg-linear-to-b from-text-primary from-30% to-text-muted bg-clip-text text-4xl leading-9.5 font-bold tracking-[-0.03em] text-transparent">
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
      <BottomNav active="beranda" />
    </Page>
  )
}

// Tapping the name reopens "Mau dipanggil apa?".
function Greeting({ name, hour }: { readonly name: string; readonly hour: number }) {
  return (
    <p className="text-[17px] font-semibold text-text-muted">
      {greeting(hour)},{" "}
      <Link to="." search={{ nama: true }} className="text-text-primary underline decoration-text-dim decoration-dotted underline-offset-4">
        {name}
      </Link>{" "}
      👋
    </p>
  )
}
