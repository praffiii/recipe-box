import { useRouter } from "@tanstack/react-router"
import { useState } from "react"
import { callApi } from "../api.ts"

/**
 * The signed-in person's star on a recipe. Tapping shows the new state at once; if saving fails,
 * the star goes back. The page's data reloads afterwards so Favorit lists stay right.
 */
export const useFavorite = (recipe: { readonly id: string; readonly favorite: boolean }) => {
  const router = useRouter()
  const [pending, setPending] = useState<boolean | null>(null)
  const favorite = pending ?? recipe.favorite

  const toggle = async () => {
    const next = !favorite
    setPending(next)
    // On failure there's nothing to reload: dropping `pending` shows the old star again.
    await callApi((client) => client.recipes.setFavorite({ params: { id: recipe.id }, payload: { favorite: next } })).then(
      () => router.invalidate(),
      () => undefined
    )
    setPending(null)
  }

  return { favorite, toggle: () => void toggle() }
}
