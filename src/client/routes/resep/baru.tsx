import { createFileRoute, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { TITLE_MAX_LENGTH } from "../../../shared/api.ts"
import { RecipeForm } from "../../components/RecipeForm.tsx"

// Screen 7b, Resep baru ("Ketik sendiri"): the empty recipe form. Only the title is required.
export const Route = createFileRoute("/resep/baru")({
  // `?judul=` starts the title, e.g. from "Tambah resep ini" after a search found nothing.
  validateSearch: (search: { readonly judul?: unknown }): { judul?: string } =>
    typeof search.judul === "string" ? { judul: search.judul.slice(0, TITLE_MAX_LENGTH) } : {},
  component: NewRecipe
})

function NewRecipe() {
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  const { judul = "" } = Route.useSearch()
  return (
    <RecipeForm
      heading="Resep baru"
      initial={{ title: judul, text: "", photos: [] }}
      onCancel={() => (canGoBack ? router.history.back() : void navigate({ to: "/" }))}
      // Replace the form in history, so back from the new recipe goes home.
      onSaved={(id) => void navigate({ to: "/resep/$id", params: { id }, replace: true })}
    />
  )
}
