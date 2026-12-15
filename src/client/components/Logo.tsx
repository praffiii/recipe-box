import { CookingPotIcon } from "@phosphor-icons/react"

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-8 items-center justify-center rounded-md bg-linear-to-b from-button-from to-button-to text-primary-foreground">
        <CookingPotIcon size={18} weight="bold" />
      </div>
      <span className="text-lg font-semibold text-text-primary">Resep Keluarga</span>
    </div>
  )
}
