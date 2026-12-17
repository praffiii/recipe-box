import { HouseIcon, MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { cn } from "@/lib/utils"
import { buttonVariants } from "./ui/button.tsx"

/** The phone's bottom bar on the home screens: Beranda, ＋ (add a recipe) and Cari. */
export function BottomNav({ active }: { readonly active: "beranda" | "cari" }) {
  const item = "flex min-h-11 min-w-16 flex-col items-center justify-center gap-1 text-xs font-medium"
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-bg/82 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-[10px]">
      <div className="mx-auto flex h-17.5 max-w-160 items-center justify-between px-7">
        <Link to="/" className={cn(item, active === "beranda" ? "text-text-primary" : "text-text-muted")}>
          <HouseIcon size={24} weight={active === "beranda" ? "fill" : "regular"} />
          Beranda
        </Link>
        <Link to="/resep/baru" aria-label="Tambah resep" className={buttonVariants({ className: "h-10.5 w-16 [&_svg]:size-5.5" })}>
          <PlusIcon weight="bold" />
        </Link>
        <Link to="/cari" className={cn(item, active === "cari" ? "text-text-primary" : "text-text-muted")}>
          <MagnifyingGlassIcon size={24} weight={active === "cari" ? "bold" : "regular"} />
          Cari
        </Link>
      </div>
    </nav>
  )
}
