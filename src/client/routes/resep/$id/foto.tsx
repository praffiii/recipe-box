import { CaretLeftIcon, CaretRightIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react"
import { createFileRoute, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { useLayoutEffect, useRef, useState } from "react"
import { photoUrl } from "../../../../shared/api.ts"
import { callApi } from "../../../api.ts"
import { RoundButton } from "../../../components/RoundButton.tsx"

// Screen 3c, Catatan asli: the recipe's photos full screen. Swipe between them; pinch zoom is the
// phone's own. Always dark, like a photo viewer. ✕ goes back, so the recipe page keeps its scroll.
export const Route = createFileRoute("/resep/$id/foto")({
  // `?ke=` is the photo to open on (0-based).
  validateSearch: (search: { readonly ke?: unknown }): { ke?: number } =>
    typeof search.ke === "number" && Number.isInteger(search.ke) && search.ke > 0 ? { ke: search.ke } : {},
  loader: ({ params: { id } }) => callApi((client) => client.recipes.get({ params: { id } })),
  component: Photos
})

function Photos() {
  const recipe = Route.useLoaderData()
  const { ke = 0 } = Route.useSearch()
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  const stripRef = useRef<HTMLDivElement>(null)
  const count = recipe.photoIds.length
  const [shown, setShown] = useState(Math.min(ke, Math.max(count - 1, 0)))

  const close = () => (canGoBack ? router.history.back() : void navigate({ to: "/resep/$id", params: { id: recipe.id } }))
  const show = (index: number) => {
    const strip = stripRef.current
    if (strip !== null) strip.scrollTo({ left: Math.min(Math.max(index, 0), count - 1) * strip.clientWidth, behavior: "smooth" })
  }

  // Open on the photo that was tapped, with the viewer focused for the keyboard.
  const opened = useRef(false)
  useLayoutEffect(() => {
    const strip = stripRef.current
    if (opened.current || strip === null) return
    opened.current = true
    strip.scrollLeft = shown * strip.clientWidth
    strip.focus()
  }, [shown])

  return (
    <div
      className="dark fixed inset-0 z-30 flex flex-col bg-bg text-text-primary"
      // Keyboard on a computer: ← → between photos, Esc to close.
      onKeyDown={(event) => {
        if (event.key === "Escape") close()
        if (event.key === "ArrowRight") show(shown + 1)
        if (event.key === "ArrowLeft") show(shown - 1)
      }}
    >
      <div className="relative flex items-center justify-center px-5 pt-[calc(env(safe-area-inset-top)+0.875rem)]">
        <RoundButton overPhoto aria-label="Tutup" onClick={close} className="absolute left-5">
          <XIcon size={22} weight="bold" />
        </RoundButton>
        {count > 1 && (
          <span className="flex h-9 items-center rounded-full border border-ink/15 bg-ink/8 px-3.5 text-base font-semibold tabular-nums">
            {shown + 1} / {count}
          </span>
        )}
      </div>
      <div
        ref={stripRef}
        tabIndex={-1}
        onScroll={(event) => setShown(Math.round(event.currentTarget.scrollLeft / Math.max(event.currentTarget.clientWidth, 1)))}
        className="flex flex-1 snap-x snap-mandatory overflow-x-auto overscroll-contain outline-none [scrollbar-width:none]"
      >
        {recipe.photoIds.map((photoId, i) => (
          <div key={photoId} className="flex w-full shrink-0 snap-center items-center justify-center px-2 py-4">
            <img src={photoUrl(photoId)} alt={`Foto ${i + 1} dari ${count}`} className="max-h-full max-w-full rounded-md object-contain" />
          </div>
        ))}
      </div>
      <div className="flex flex-col items-center gap-2 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {count > 1 && (
          <div className="flex items-center gap-1.5" aria-hidden>
            {recipe.photoIds.map((photoId, i) => (
              <span key={photoId} className={`h-1.5 rounded-full transition-all ${i === shown ? "w-5 bg-text-primary" : "w-1.5 bg-ink/30"}`} />
            ))}
          </div>
        )}
        <p className="text-center text-[17px] font-semibold">
          Catatan asli {recipe.author} · {recipe.title}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-text-muted">
          <MagnifyingGlassIcon size={16} />
          <span className="lg:hidden">Cubit untuk perbesar{count > 1 ? " · geser untuk foto lain" : ""}</span>
          <span className="hidden lg:inline">{count > 1 ? "Tekan ← → untuk foto lain · " : ""}Esc untuk keluar</span>
        </p>
      </div>
      {/* On a computer there is no swipe: arrows at the sides. */}
      {count > 1 && (
        <>
          <RoundButton overPhoto aria-label="Foto sebelumnya" disabled={shown === 0} onClick={() => show(shown - 1)} className="absolute top-1/2 left-5 hidden -translate-y-1/2 disabled:opacity-30 lg:flex">
            <CaretLeftIcon size={22} weight="bold" />
          </RoundButton>
          <RoundButton overPhoto aria-label="Foto berikutnya" disabled={shown === count - 1} onClick={() => show(shown + 1)} className="absolute top-1/2 right-5 hidden -translate-y-1/2 disabled:opacity-30 lg:flex">
            <CaretRightIcon size={22} weight="bold" />
          </RoundButton>
        </>
      )}
    </div>
  )
}
