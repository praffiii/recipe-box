import { createFileRoute, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { useState } from "react"
import { callApi } from "../../../api.ts"
import { ConfirmDelete } from "../../../components/ConfirmDelete.tsx"
import { RecipeForm } from "../../../components/RecipeForm.tsx"

// Screen 5, Ubah resep: anyone in the family edits any recipe. "Hapus resep" moves it to Baru dihapus.
export const Route = createFileRoute("/resep/$id/ubah")({
  loader: ({ params: { id } }) => callApi((client) => client.recipes.get({ params: { id } })),
  // Never from cache: the form starts from this data once, so it must be the latest save
  // (yours a moment ago, or someone else's).
  gcTime: 0,
  component: EditRecipe
})

function EditRecipe() {
  const recipe = Route.useLoaderData()
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  const [confirming, setConfirming] = useState(false)
  const toRecipe = () => (canGoBack ? router.history.back() : void navigate({ to: "/resep/$id", params: { id: recipe.id }, replace: true }))

  return (
    <>
      <RecipeForm
        heading="Ubah resep"
        recipeId={recipe.id}
        initial={{ title: recipe.title, text: recipe.text, photos: recipe.photoIds.map((id) => ({ kind: "saved", id })) }}
        onCancel={toRecipe}
        onSaved={() => {
          // Back to the recipe page, which loads the saved version.
          void router.invalidate()
          toRecipe()
        }}
        onDelete={() => setConfirming(true)}
      />
      <ConfirmDelete
        open={confirming}
        onOpenChange={setConfirming}
        title={recipe.title}
        forever={false}
        onConfirm={async () => {
          await callApi((client) => client.recipes.remove({ params: { id: recipe.id } }))
          await navigate({ to: "/semua", replace: true })
        }}
      />
    </>
  )
}
