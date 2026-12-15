import { CookingPotIcon, HouseIcon, MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react"
import { createFileRoute, getRouteApi, Link, useNavigate } from "@tanstack/react-router"
import { useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import type { RecipeSummary } from "../../shared/api.ts"
import { callApi } from "../api.ts"
import { buttonVariants } from "../components/ui/button.tsx"
import { monogram } from "../format.ts"
import { displayName, greeting } from "../greeting.ts"

const root = getRouteApi("__root__")

// Screen 2, Semua resep. The Hari ini and Favorit tabs come with those features.
export const Route = createFileRoute("/")({
  // `?q=` is the search, so back and reload keep it.
  validateSearch: (search: { readonly q?: unknown }): { q?: string } => {
    const q = typeof search.q === "number" ? String(search.q) : search.q
    return typeof q === "string" && q.trim() !== "" ? { q } : {}
  },
  loaderDeps: ({ search: { q } }) => ({ q }),
  loader: ({ deps: { q } }) => callApi((client) => client.recipes.list({ query: q === undefined ? {} : { q } })),
  component: Home
})

function Home() {
  const { me, hour } = root.useLoaderData()
  const recipes = Route.useLoaderData()
  const { q = "" } = Route.useSearch()
  const navigate = useNavigate({ from: "/" })
  const searchRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState(q)

  // Search a moment after typing stops, not on every key.
  useEffect(() => {
    if (query.trim() === q.trim()) return
    const timer = setTimeout(() => void navigate({ search: query.trim() === "" ? {} : { q: query }, replace: true }), 300)
    return () => clearTimeout(timer)
  }, [query, q, navigate])

  const nav = <BottomNav onSearch={() => searchRef.current?.focus()} />

  // Screen 11a: nothing to search yet.
  if (recipes.length === 0 && q === "") {
    return (
      <>
        <div className="flex min-h-[calc(100dvh-14rem)] items-center">
          <EmptyState
            icon={<CookingPotIcon size={42} />}
            title="Belum ada resep"
            body="Jadi yang pertama! Ketik resep keluarga, nanti bisa ditambah foto."
            action={{ label: "Tambah resep", search: {} }}
          />
        </div>
        {nav}
      </>
    )
  }

  return (
    <div className="flex flex-col pb-32">
      {/* Where the tabs will sit. Tapping the name reopens "Mau dipanggil apa?". */}
      <p className="text-[17px] font-semibold text-text-muted">
        {greeting(hour)},{" "}
        <Link to="." search={{ nama: true }} className="text-text-primary underline decoration-text-dim decoration-dotted underline-offset-4">
          {displayName(me)}
        </Link>{" "}
        👋
      </p>
      <h1 className="mt-6 bg-linear-to-b from-text-primary from-30% to-text-muted bg-clip-text text-4xl leading-9.5 font-bold tracking-[-0.03em] text-transparent">
        Semua resep
        <br />
        keluarga
      </h1>
      <label className="mt-6 flex h-13.5 items-center gap-2.5 rounded-md border bg-surface-2 pl-4 text-text-muted shadow-xs inset-shadow-[0_1px_0_color-mix(in_oklab,var(--ink)_6%,transparent)] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <MagnifyingGlassIcon size={20} className="shrink-0" />
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari resep atau bahan"
          aria-label="Cari resep atau bahan"
          enterKeyHint="search"
          className="h-full min-w-0 flex-1 bg-transparent pr-4 text-[17px] text-text-primary outline-none placeholder:text-text-muted"
        />
      </label>
      {recipes.length === 0 ? (
        // Screen 11b. "Tambah resep ini" starts a recipe with the search as its title.
        <div className="pt-12">
          <EmptyState
            icon={<MagnifyingGlassIcon size={42} />}
            title={`Tidak ketemu "${q.trim()}"`}
            body="Coba kata lain, misalnya nama bahannya. Atau mungkin belum ada yang menulis resep ini."
            action={{ label: "Tambah resep ini", search: { judul: q.trim() } }}
          />
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <RecipeTile recipe={recipe} />
            </li>
          ))}
        </ul>
      )}
      {nav}
    </div>
  )
}

// A recipe without a photo shows its initials (monogram) where the photo would be.
function RecipeTile({ recipe }: { readonly recipe: RecipeSummary }) {
  return (
    <Link
      to="/resep/$id"
      params={{ id: recipe.id }}
      className="block overflow-hidden rounded-xl border bg-surface transition-colors outline-none hover:border-ink/16 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div aria-hidden className="flex h-29 items-end bg-linear-to-br from-surface-2 to-surface pb-1.5 pl-2.5">
        <span className="text-[60px] leading-[0.85] font-bold tracking-[-0.05em] text-ink/6">{monogram(recipe.title)}</span>
      </div>
      <div className="flex flex-col gap-0.5 px-3 pt-2.5 pb-3">
        <span className="truncate text-base font-semibold text-text-primary">{recipe.title}</span>
        <span className="truncate text-sm text-text-muted">{recipe.author}</span>
      </div>
    </Link>
  )
}

interface EmptyStateProps {
  readonly icon: ReactNode
  readonly title: string
  readonly body: string
  readonly action: { readonly label: string; readonly search: { judul?: string } }
}

function EmptyState({ icon, title, body, action }: EmptyStateProps) {
  return (
    <div className="flex w-full flex-col items-center gap-3.5 text-center">
      <div className="mb-1 flex size-22 items-center justify-center rounded-3xl border border-accent-glow/35 bg-linear-to-b from-accent-glow/28 to-accent-glow/10 text-accent-text">
        {icon}
      </div>
      <h2 className="text-[26px] leading-8 font-bold tracking-[-0.015em] break-words text-text-primary">{title}</h2>
      <p className="text-[17px] text-text-muted">{body}</p>
      <Link to="/resep/baru" search={action.search} className={buttonVariants({ size: "xl", className: "mt-3.5 w-full text-lg" })}>
        <PlusIcon weight="bold" />
        {action.label}
      </Link>
    </div>
  )
}

// "Dari foto" isn't built yet, so ＋ goes straight to typing a recipe.
function BottomNav({ onSearch }: { readonly onSearch: () => void }) {
  const item = "flex min-w-16 flex-col items-center gap-1 text-xs font-medium"
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t bg-bg/82 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-[10px]">
      <div className="mx-auto flex h-17.5 max-w-160 items-center justify-between px-7">
        <Link to="/" className={`${item} text-text-primary`}>
          <HouseIcon size={24} weight="fill" />
          Beranda
        </Link>
        <Link to="/resep/baru" aria-label="Tambah resep" className={buttonVariants({ className: "h-10.5 w-16 [&_svg]:size-5.5" })}>
          <PlusIcon weight="bold" />
        </Link>
        <button type="button" onClick={onSearch} className={`${item} text-text-muted`}>
          <MagnifyingGlassIcon size={24} />
          Cari
        </button>
      </div>
    </nav>
  )
}
