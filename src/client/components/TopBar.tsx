import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react"
import { getRouteApi, Link, useMatchRoute, useNavigate, useSearch } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { displayName } from "../greeting.ts"
import { AddRecipeSheet } from "./AddRecipeSheet.tsx"
import { Logo } from "./Logo.tsx"
import { Button } from "./ui/button.tsx"

const root = getRouteApi("__root__")

/**
 * The computer's top bar (D1, D2), in place of the phone's bottom bar: logo, search, "Tambah resep"
 * and the avatar, which reopens "Mau dipanggil apa?". Searching filters the Semua grid in place.
 */
export function TopBar() {
  const { me } = root.useLoaderData()
  const navigate = useNavigate()
  const onAll = useMatchRoute()({ to: "/semua" }) !== false
  const search = useSearch({ strict: false })
  // Only the Semua grid's search shows here; Cari keeps its own.
  const q = onAll ? (search.q ?? "") : ""
  const [query, setQuery] = useState(q)
  // Leaving Semua clears the box; coming back (e.g. with the back button) shows that page's search.
  const [wasOnAll, setWasOnAll] = useState(onAll)
  if (onAll !== wasOnAll) {
    setWasOnAll(onAll)
    setQuery(q)
  }
  const [adding, setAdding] = useState(false)
  const name = displayName(me)

  // Search a moment after typing stops, not on every key. The bar stays mounted across pages, so typing isn't interrupted.
  useEffect(() => {
    if (query.trim() === q.trim()) return
    const timer = setTimeout(() => void navigate({ to: "/semua", search: query.trim() === "" ? {} : { q: query }, replace: onAll }), 300)
    return () => clearTimeout(timer)
  }, [query, q, onAll, navigate])

  return (
    <header className="sticky top-0 z-20 hidden border-b bg-bg/82 backdrop-blur-[10px] lg:block">
      <div className="mx-auto flex h-17 max-w-300 items-center gap-6 px-10">
        <Link to="/" aria-label="Beranda" className="shrink-0 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Logo />
        </Link>
        <label className="mx-auto flex h-11 w-full max-w-110 items-center gap-2.5 rounded-lg border bg-surface-2 pl-3.5 text-text-muted focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <MagnifyingGlassIcon size={18} className="shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari resep atau bahan"
            aria-label="Cari resep atau bahan"
            className="h-full min-w-0 flex-1 bg-transparent pr-3 text-[15px] text-text-primary outline-none placeholder:text-text-muted"
          />
        </label>
        <Button size="lg" onClick={() => setAdding(true)} className="h-10 shrink-0 px-4 text-[15px] font-semibold">
          <PlusIcon weight="bold" />
          Tambah resep
        </Button>
        <Link
          to="."
          search={{ nama: true }}
          aria-label="Ganti nama panggilan"
          title={`${name} · ganti nama panggilan`}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-b from-button-from to-button-to text-base font-bold text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {name[0]?.toUpperCase()}
        </Link>
      </div>
      <AddRecipeSheet open={adding} onOpenChange={setAdding} />
    </header>
  )
}
