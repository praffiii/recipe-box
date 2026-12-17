import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { EmptyState } from "./EmptyState.tsx"
import { buttonVariants } from "./ui/button.tsx"

/** Screen 11b, a search that found nothing. "Tambah resep ini" starts a recipe with the search as its title. */
export function NoMatch({ query }: { readonly query: string }) {
  return (
    <EmptyState
      icon={<MagnifyingGlassIcon size={42} />}
      title={`Tidak ketemu "${query}"`}
      body="Coba kata lain, misalnya nama bahannya. Atau mungkin belum ada yang menulis resep ini."
    >
      <Link to="/resep/baru" search={{ judul: query }} className={buttonVariants({ size: "xl", className: "text-lg" })}>
        <PlusIcon weight="bold" />
        Tambah resep ini
      </Link>
    </EmptyState>
  )
}
