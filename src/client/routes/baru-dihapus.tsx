import { ArrowCounterClockwiseIcon, CaretLeftIcon, InfoIcon, TrashIcon } from "@phosphor-icons/react"
import { createFileRoute, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { useState } from "react"
import type { DeletedRecipe } from "../../shared/api.ts"
import { callApi } from "../api.ts"
import { ConfirmDelete } from "../components/ConfirmDelete.tsx"
import { Page } from "../components/Page.tsx"
import { RoundButton } from "../components/RoundButton.tsx"
import { Thumbnail } from "../components/Thumbnail.tsx"
import { Button } from "../components/ui/button.tsx"
import { timeAgo } from "../format.ts"

// Screen 9, Baru dihapus: deleted recipes wait here until someone restores them or erases them for good.
export const Route = createFileRoute("/baru-dihapus")({
  staticData: { topBar: true },
  loader: async () => ({
    recipes: await callApi((client) => client.deleted.list()),
    // Read once per load, not on every render.
    now: Date.now()
  }),
  component: RecentlyDeleted
})

function RecentlyDeleted() {
  const { recipes, now } = Route.useLoaderData()
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  const [erasing, setErasing] = useState<DeletedRecipe | null>(null)

  return (
    <Page className="flex flex-col gap-5 pb-16">
      <RoundButton overPhoto={false} aria-label="Kembali" onClick={() => (canGoBack ? router.history.back() : void navigate({ to: "/semua" }))}>
        <CaretLeftIcon size={22} weight="bold" />
      </RoundButton>
      <h1 className="text-[34px] leading-10 font-bold tracking-[-0.03em] text-text-primary">Baru dihapus</h1>
      <p className="flex gap-2.5 rounded-lg border bg-surface px-3.5 py-3 text-[15px] text-text-muted">
        <InfoIcon size={20} className="mt-0.5 shrink-0" />
        Resep di sini masih bisa dikembalikan. Hapus selamanya kalau sudah yakin.
      </p>
      {recipes.length === 0 ? (
        <p className="pt-6 text-center text-[17px] text-text-muted">Tidak ada resep yang baru dihapus.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <DeletedCard recipe={recipe} now={now} onErase={() => setErasing(recipe)} />
            </li>
          ))}
        </ul>
      )}
      <ConfirmDelete
        open={erasing !== null}
        onOpenChange={(open) => !open && setErasing(null)}
        title={erasing?.title ?? ""}
        forever
        onConfirm={async () => {
          if (erasing === null) return
          const { id } = erasing
          await callApi((client) => client.deleted.purge({ params: { id } }))
          await router.invalidate()
        }}
      />
    </Page>
  )
}

function DeletedCard({ recipe, now, onErase }: { readonly recipe: DeletedRecipe; readonly now: number; readonly onErase: () => void }) {
  const router = useRouter()
  const [restoring, setRestoring] = useState(false)
  const [failed, setFailed] = useState(false)

  const restore = async () => {
    setRestoring(true)
    setFailed(false)
    await callApi((client) => client.deleted.restore({ params: { id: recipe.id } })).then(
      () => router.invalidate(),
      () => setFailed(true)
    )
    setRestoring(false)
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-xl border bg-surface p-3.5">
      <div className="flex items-center gap-3.5">
        <Thumbnail title={recipe.title} photoId={recipe.photoId} className="size-14 shrink-0 rounded-lg text-sm" />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-lg font-semibold text-text-primary">{recipe.title}</span>
          <span className="text-[15px] text-text-muted">
            Dihapus {recipe.deletedBy} · {timeAgo(recipe.deletedAt, now)}
          </span>
        </div>
      </div>
      {failed && <p className="text-[15px] text-danger-text">Belum bisa dikembalikan. Periksa internet, lalu coba lagi.</p>}
      <div className="grid grid-cols-2 gap-2.5">
        <Button
          type="button"
          size="xl"
          disabled={restoring}
          onClick={() => void restore()}
          className="h-12 border-transparent bg-text-primary bg-none text-[17px] text-bg shadow-none inset-shadow-none hover:brightness-90"
        >
          <ArrowCounterClockwiseIcon weight="bold" />
          {restoring ? "Sebentar…" : "Kembalikan"}
        </Button>
        <Button type="button" variant="destructive" size="xl" onClick={onErase} className="h-12 border-danger/35 text-[17px] font-semibold text-danger-text">
          <TrashIcon />
          Hapus
        </Button>
      </div>
    </div>
  )
}
