import { MagnifyingGlassIcon, PlusIcon, XIcon } from "@phosphor-icons/react"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { useEffect, useRef, useState } from "react"
import type { RecipeSummary } from "../../shared/api.ts"
import { callApi } from "../api.ts"
import { BottomNav } from "../components/BottomNav.tsx"
import { EmptyState } from "../components/EmptyState.tsx"
import { Page } from "../components/Page.tsx"
import { Thumbnail } from "../components/Thumbnail.tsx"
import { buttonVariants } from "../components/ui/button.tsx"
import { splitMatches } from "../format.ts"

// Screen 8, Cari: results show a thumbnail, the title and the matching bit of the recipe text.
export const Route = createFileRoute("/cari")({
  staticData: { topBar: true },
  // `?q=` is the search, so back and reload keep it.
  validateSearch: (search: { readonly q?: unknown }): { q?: string } => {
    const q = typeof search.q === "number" ? String(search.q) : search.q
    return typeof q === "string" && q.trim() !== "" ? { q } : {}
  },
  loaderDeps: ({ search: { q } }) => ({ q }),
  loader: ({ deps: { q } }) => (q === undefined ? [] : callApi((client) => client.recipes.list({ query: { q } }))),
  component: Search
})

function Search() {
  const results = Route.useLoaderData()
  const { q = "" } = Route.useSearch()
  const navigate = useNavigate({ from: "/cari" })
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState(q)

  // Search a moment after typing stops, not on every key.
  useEffect(() => {
    if (query.trim() === q.trim()) return
    const timer = setTimeout(() => void navigate({ search: query.trim() === "" ? {} : { q: query }, replace: true }), 300)
    return () => clearTimeout(timer)
  }, [query, q, navigate])

  const searched = q.trim()

  return (
    <Page className="pb-36">
      <h1 className="text-[34px] leading-10 font-bold tracking-[-0.03em] text-text-primary">Cari resep</h1>
      <label className="mt-5 flex h-14 items-center gap-2.5 rounded-lg border bg-surface-2 pl-4 text-text-muted focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <MagnifyingGlassIcon size={22} className="shrink-0" />
        <input
          ref={inputRef}
          type="search"
          // Cari is opened to type: the keyboard comes up straight away.
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari resep atau bahan"
          aria-label="Cari resep atau bahan"
          enterKeyHint="search"
          className="h-full min-w-0 flex-1 bg-transparent text-xl text-text-primary outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:hidden"
        />
        {query !== "" && (
          <button
            type="button"
            aria-label="Hapus pencarian"
            onClick={() => {
              setQuery("")
              inputRef.current?.focus()
            }}
            className="mr-2 flex size-11 items-center justify-center"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-ink/12 text-text-primary">
              <XIcon size={14} weight="bold" />
            </span>
          </button>
        )}
      </label>
      {searched !== "" &&
        (results.length === 0 ? (
          // Screen 11b. "Tambah resep ini" starts a recipe with the search as its title.
          <div className="pt-12">
            <EmptyState
              icon={<MagnifyingGlassIcon size={42} />}
              title={`Tidak ketemu "${searched}"`}
              body="Coba kata lain, misalnya nama bahannya. Atau mungkin belum ada yang menulis resep ini."
            >
              <Link to="/resep/baru" search={{ judul: searched }} className={buttonVariants({ size: "xl", className: "text-lg" })}>
                <PlusIcon weight="bold" />
                Tambah resep ini
              </Link>
            </EmptyState>
          </div>
        ) : (
          <>
            <p className="mt-4 text-[15px] text-text-muted">
              {`${results.length} resep pakai "${searched}"`}
            </p>
            <ul className="mt-3 flex flex-col gap-2.5">
              {results.map((recipe) => (
                <li key={recipe.id}>
                  <Result recipe={recipe} query={searched} />
                </li>
              ))}
            </ul>
          </>
        ))}
      <BottomNav active="cari" />
    </Page>
  )
}

function Result({ recipe, query }: { readonly recipe: RecipeSummary; readonly query: string }) {
  return (
    <Link
      to="/resep/$id"
      params={{ id: recipe.id }}
      className="flex items-center gap-3.5 rounded-xl border bg-surface p-3 transition-colors outline-none hover:border-ink/16 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Thumbnail title={recipe.title} photoId={recipe.photoId} className="size-17 shrink-0 rounded-lg text-sm" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-lg font-semibold text-text-primary">
          <Highlighted text={recipe.title} query={query} />
        </span>
        {recipe.snippet !== null && (
          <span className="line-clamp-2 text-[15px] leading-5 text-text-muted">
            <Highlighted text={recipe.snippet} query={query} />
          </span>
        )}
        <span className="text-sm text-text-dim">oleh {recipe.author}</span>
      </div>
    </Link>
  )
}

function Highlighted({ text, query }: { readonly text: string; readonly query: string }) {
  return splitMatches(text, query).map((piece, i) =>
    piece.match ? (
      <mark key={i} className="bg-transparent font-semibold text-accent-text">
        {piece.text}
      </mark>
    ) : (
      piece.text
    )
  )
}
