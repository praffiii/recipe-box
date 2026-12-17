import { HouseIcon, MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { AddRecipeSheet } from "./AddRecipeSheet.tsx"
import { Button } from "./ui/button.tsx"

/** The phone's bottom bar on the home screens: Beranda, ＋ (add a recipe) and Cari. Computers get the top bar instead. */
export function BottomNav({ active }: { readonly active: "beranda" | "cari" }) {
  const item = "flex min-h-11 min-w-16 flex-col items-center justify-center gap-1 text-xs font-medium"
  const [adding, setAdding] = useState(false)
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t lg:hidden bg-bg/82 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-[10px]">
      <div className="mx-auto flex h-17.5 max-w-160 items-center justify-between px-7">
        <Link to="/" className={cn(item, active === "beranda" ? "text-text-primary" : "text-text-muted")}>
          <HouseIcon size={24} weight={active === "beranda" ? "fill" : "regular"} />
          Beranda
        </Link>
        <Button type="button" aria-label="Tambah resep" onClick={() => setAdding(true)} className="h-10.5 w-16 [&_svg]:size-5.5">
          <PlusIcon weight="bold" />
        </Button>
        <Link to="/cari" className={cn(item, active === "cari" ? "text-text-primary" : "text-text-muted")}>
          <MagnifyingGlassIcon size={24} weight={active === "cari" ? "bold" : "regular"} />
          Cari
        </Link>
      </div>
      <AddRecipeSheet open={adding} onOpenChange={setAdding} />
    </nav>
  )
}
