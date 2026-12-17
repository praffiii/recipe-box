import { ArrowBendDownRightIcon, CaretLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react"
import { createFileRoute, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { useEffect, useRef, useState } from "react"
import { photoUrl } from "../../../../shared/api.ts"
import { callApi } from "../../../api.ts"
import { Inline } from "../../../components/RecipeText.tsx"
import { RoundButton } from "../../../components/RoundButton.tsx"
import { useWakeLock } from "../../../lib/useWakeLock.ts"
import { parseRecipeText } from "../../../recipeText.ts"
import type { Block, Line } from "../../../recipeText.ts"

// Screens 3b and D3, Mode masak: one block of the recipe per screen in very large text, like
// Instagram Stories. Always dark, and the screen stays on. Tap the right side or "Lanjut" to go on.
export const Route = createFileRoute("/resep/$id/masak")({
  loader: ({ params: { id } }) => callApi((client) => client.recipes.get({ params: { id } })),
  component: CookMode
})

function CookMode() {
  const recipe = Route.useLoaderData()
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  useWakeLock()
  const blocks = parseRecipeText(recipe.text)
  const count = blocks.length
  const [step, setStep] = useState(0)
  const block = blocks[step]
  const last = step >= count - 1
  const photoId = recipe.photoIds[0]

  const close = () => (canGoBack ? router.history.back() : void navigate({ to: "/resep/$id", params: { id: recipe.id } }))
  const next = () => (last ? close() : setStep(step + 1))
  const back = () => setStep(Math.max(step - 1, 0))

  // Focused on open so the keyboard works at once; key presses on the buttons bubble up to it.
  const screenRef = useRef<HTMLDivElement>(null)
  useEffect(() => screenRef.current?.focus(), [])

  return (
    <div
      ref={screenRef}
      tabIndex={-1}
      className="dark fixed inset-0 z-30 flex flex-col overflow-hidden bg-bg text-text-primary outline-none"
      // Keyboard on a computer: → or space for next, ← for back, Esc to leave. Space on a focused button presses that button.
      onKeyDown={(event) => {
        if (event.key === "Escape") close()
        else if (event.key === "ArrowLeft") back()
        else if (event.key === "ArrowRight" || (event.key === " " && event.target === event.currentTarget)) {
          event.preventDefault()
          next()
        }
      }}
    >
      {photoId === undefined ? (
        <div aria-hidden className="absolute -top-40 left-1/2 h-105 w-130 -translate-x-1/2 rounded-full bg-accent-glow/25 blur-[90px]" />
      ) : (
        <>
          <img aria-hidden src={photoUrl(photoId)} alt="" className="absolute inset-0 size-full scale-125 object-cover blur-[30px]" />
          <div aria-hidden className="absolute inset-0 bg-linear-to-b from-bg/72 via-bg/84 to-bg/95" />
        </>
      )}

      <div className="relative mx-auto flex w-full max-w-200 flex-col gap-4 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] lg:px-0 lg:pt-6">
        <div className="flex gap-1.5" aria-hidden>
          {blocks.map((_, i) => (
            <span key={i} className={`h-1 flex-1 rounded-xs ${i <= step ? "bg-text-primary" : "bg-ink/25"}`} />
          ))}
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate font-semibold">{recipe.title}</p>
            {count > 0 && (
              <p className="text-sm text-text-muted" aria-live="polite">
                Langkah {step + 1} dari {count}
              </p>
            )}
          </div>
          <RoundButton overPhoto aria-label="Keluar dari mode masak" onClick={close} className="size-10">
            <XIcon size={22} weight="bold" />
          </RoundButton>
        </div>
      </div>

      {/* Tapping the right two thirds goes on, the left third goes back. Long blocks scroll. */}
      <div
        className="relative flex-1 overflow-y-auto"
        onClick={(event) => {
          const { left, width } = event.currentTarget.getBoundingClientRect()
          if (event.clientX - left > width / 3) next()
          else back()
        }}
      >
        <div className="mx-auto flex min-h-full max-w-200 flex-col justify-center px-5 py-10 lg:px-16">
          {block === undefined ? <p className="text-[34px] leading-10.5 font-semibold text-text-muted">Belum ada isi resep.</p> : <BlockView block={block} />}
        </div>
      </div>

      <div className="relative mx-auto flex w-full max-w-200 flex-col gap-4 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:flex-row-reverse lg:items-center lg:px-0 lg:pb-6">
        <p className="text-center text-[15px] text-text-muted lg:hidden">Ketuk sisi kanan layar untuk lanjut</p>
        <p className="hidden flex-1 text-center text-[13px] text-text-muted lg:block">Tekan → atau spasi untuk lanjut · Esc untuk keluar</p>
        <div className="flex gap-2.5 lg:contents">
          <button
            type="button"
            onClick={next}
            className="flex h-14.5 flex-1 items-center justify-center gap-2 rounded-[10px] bg-text-primary text-lg font-bold text-bg inset-shadow-[0_1px_0_var(--button-highlight)] transition hover:brightness-95 lg:order-first lg:h-10 lg:flex-none lg:px-4 lg:text-sm"
          >
            {last ? "Selesai" : "Lanjut"}
            {!last && <CaretRightIcon size={20} weight="bold" className="lg:size-4" />}
          </button>
          <button
            type="button"
            onClick={back}
            disabled={step === 0}
            className="order-first flex h-14.5 flex-1 items-center justify-center gap-2 rounded-[10px] border border-ink/12 bg-ink/6 text-lg font-semibold backdrop-blur-[10px] transition hover:bg-ink/10 disabled:opacity-50 lg:order-last lg:h-10 lg:flex-none lg:px-4 lg:text-sm"
          >
            <CaretLeftIcon size={20} weight="bold" className="lg:size-4" />
            Kembali
          </button>
        </div>
      </div>
    </div>
  )
}

function BlockView({ block }: { readonly block: Block }) {
  return (
    <div className="flex flex-col items-start gap-4.5 lg:gap-6">
      {block.map((part, i) =>
        part.kind === "bracket" ? (
          <div key={i} className="flex flex-col items-start gap-2.5 lg:gap-4">
            {part.lines.map((line, j) => (
              <LineView key={j} line={line} />
            ))}
            <Action text={part.action} />
          </div>
        ) : (
          <LineView key={i} line={part} />
        )
      )}
    </div>
  )
}

const BIG = "text-[34px] leading-10.5 font-semibold tracking-[-0.02em] break-words lg:text-[52px] lg:leading-16"

function LineView({ line }: { readonly line: Line }) {
  switch (line.kind) {
    case "heading":
      return (
        <p className="rounded-md border border-accent-glow/40 bg-accent-glow/18 py-1.25 pr-3 pl-2.5 text-[15px] leading-5 font-semibold text-accent-text lg:text-lg">
          <Inline text={line.text} />
        </p>
      )
    case "step":
      return (
        <p className={`flex gap-3 ${BIG}`}>
          <span className="text-accent-text tabular-nums">{line.number}</span>
          <span className="min-w-0">
            <Inline text={line.text} />
          </span>
        </p>
      )
    case "item":
    case "plain":
      return (
        <p className={`whitespace-pre-wrap ${BIG}`}>
          <Inline text={line.text} />
        </p>
      )
  }
}

// The action is the point of the screen ("Aduk"): huge, in the violet gradient, under its lines.
function Action({ text }: { readonly text: string }) {
  const short = text.length <= 14
  return (
    <p className="flex items-center gap-3.5 pt-4.5">
      <ArrowBendDownRightIcon aria-hidden weight="bold" className="size-11 shrink-0 text-accent-text lg:size-16" />
      <span
        className={`block bg-linear-to-b from-text-primary to-accent-text bg-clip-text font-extrabold break-words text-transparent first-letter:uppercase ${
          short ? "text-[64px] leading-17 tracking-[-0.04em] lg:text-[120px] lg:leading-30" : "text-[40px] leading-12 tracking-[-0.03em] lg:text-[64px] lg:leading-18"
        }`}
      >
        <Inline text={text} />
      </span>
    </p>
  )
}
