import { Link } from "@tanstack/react-router"
import type { RecipeSummary } from "../../shared/api.ts"
import { Thumbnail } from "./Thumbnail.tsx"

/** A recipe in the grid: its first photo (or initials), the title and who added it. */
export function RecipeTile({ recipe }: { readonly recipe: RecipeSummary }) {
  return (
    <Link
      to="/resep/$id"
      params={{ id: recipe.id }}
      className="block overflow-hidden rounded-xl border bg-surface transition-colors outline-none hover:border-ink/16 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Thumbnail title={recipe.title} photoId={recipe.photoId} className="aspect-[3/2] w-full text-3xl" />
      <div className="flex flex-col gap-0.5 px-3 pt-2.5 pb-3">
        <span className="truncate text-base font-semibold text-text-primary">{recipe.title}</span>
        <span className="truncate text-sm text-text-muted">{recipe.author}</span>
      </div>
    </Link>
  )
}
