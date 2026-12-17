import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

/**
 * The round top-of-page buttons (back, Ubah, Favorit). Over a photo they are see-through "glass"
 * buttons and always dark; elsewhere they sit on the page's surface.
 */
export function RoundButton({ overPhoto, className, ...props }: ComponentProps<"button"> & { readonly overPhoto: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "flex size-11 items-center justify-center rounded-full border text-text-primary transition-colors",
        overPhoto ? "dark border-ink/20 bg-bg/40 backdrop-blur-md hover:bg-bg/60" : "bg-surface hover:bg-surface-2",
        className
      )}
      {...props}
    />
  )
}
