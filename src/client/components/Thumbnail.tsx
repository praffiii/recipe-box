import { photoUrl } from "../../shared/api.ts"
import { monogram } from "../format.ts"
import { cn } from "@/lib/utils"

/** A recipe's first photo, or its initials on a soft violet tile when it has none. */
export function Thumbnail({ title, photoId, className }: { readonly title: string; readonly photoId: string | null; readonly className?: string }) {
  if (photoId !== null) {
    return <img src={photoUrl(photoId)} alt="" loading="lazy" decoding="async" className={cn("object-cover", className)} />
  }
  return (
    <div aria-hidden className={cn("flex items-center justify-center bg-linear-to-b from-accent-glow/22 to-accent-glow/6", className)}>
      <span className="text-[1.6em] font-bold tracking-[-0.03em] text-accent-text">{monogram(title)}</span>
    </div>
  )
}
