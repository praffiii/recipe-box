import { CookingPotIcon, PlusIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { EmptyState } from "./EmptyState.tsx"
import { buttonVariants } from "./ui/button.tsx"

/** Screen 11a: no recipes yet. */
export function NoRecipes() {
  return (
    <div className="flex flex-1 items-center pb-24">
      <EmptyState icon={<CookingPotIcon size={42} />} title="Belum ada resep" body="Jadi yang pertama! Ketik resep keluarga, nanti bisa ditambah foto.">
        <Link to="/resep/baru" className={buttonVariants({ size: "xl", className: "text-lg" })}>
          <PlusIcon weight="bold" />
          Tambah resep
        </Link>
      </EmptyState>
    </div>
  )
}
