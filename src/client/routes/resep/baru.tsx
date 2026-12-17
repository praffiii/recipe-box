import { CheckIcon } from "@phosphor-icons/react"
import { createFileRoute, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { useId, useRef, useState } from "react"
import type { FormEvent } from "react"
import { TEXT_MAX_LENGTH, TITLE_MAX_LENGTH } from "../../../shared/api.ts"
import { callApi } from "../../api.ts"
import { Page } from "../../components/Page.tsx"
import { StickyBar } from "../../components/StickyBar.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Field, FieldDescription, FieldError, FieldLabel } from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"

// Screen 7b, Resep baru ("Ketik sendiri"). Photos come later; only the title is required.
export const Route = createFileRoute("/resep/baru")({
  // `?judul=` starts the title, e.g. from "Tambah resep ini" after a search found nothing.
  validateSearch: (search: { readonly judul?: unknown }): { judul?: string } =>
    typeof search.judul === "string" ? { judul: search.judul.slice(0, TITLE_MAX_LENGTH) } : {},
  component: NewRecipe
})

const PLACEHOLDER = "Bahan:\n- 1 kg daging sapi\n- 2 btr kelapa, ambil santannya\n\nCara:\n1. Tumis bumbu halus\n2. …"

function NewRecipe() {
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  const { judul = "" } = Route.useSearch()
  const [title, setTitle] = useState(judul)
  const [text, setText] = useState("")
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<"no-title" | "failed" | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const formId = useId()

  const cancel = () => (canGoBack ? router.history.back() : void navigate({ to: "/" }))

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    if (title.trim() === "") {
      setProblem("no-title")
      titleRef.current?.focus()
      return
    }
    setSaving(true)
    setProblem(null)
    try {
      const { id } = await callApi((client) => client.recipes.create({ payload: { title: title.trim(), text: text.trim() } }))
      // Replace the form in history, so back from the new recipe goes home.
      await navigate({ to: "/resep/$id", params: { id }, replace: true })
    } catch {
      setProblem("failed")
      setSaving(false)
    }
  }

  return (
    <Page className="flex flex-col gap-4 pb-36">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center">
        <button type="button" onClick={cancel} className="min-h-11 justify-self-start text-[17px] font-medium text-text-muted hover:text-text-primary">
          Batal
        </button>
        <h1 className="text-[17px] font-semibold text-text-primary">Resep baru</h1>
      </div>
      <form id={formId} onSubmit={(event) => void save(event)} className="flex flex-col gap-6">
        <Field data-invalid={problem === "no-title" || undefined}>
          <FieldLabel htmlFor={`${formId}-title`} className="text-base font-semibold text-text-primary">
            Judul
          </FieldLabel>
          <Input
            id={`${formId}-title`}
            ref={titleRef}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Contoh: Rendang Nenek"
            maxLength={TITLE_MAX_LENGTH}
            autoCapitalize="words"
            enterKeyHint="next"
            aria-invalid={problem === "no-title" || undefined}
            className="h-14 bg-surface px-4 text-xl font-medium placeholder:text-text-dim dark:bg-surface"
          />
          {problem === "no-title" && <FieldError>Judul belum diisi.</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor={`${formId}-text`} className="text-base font-semibold text-text-primary">
            Resep
          </FieldLabel>
          <FieldDescription className="text-[15px]">Tulis bebas. Satu bahan satu baris.</FieldDescription>
          <textarea
            id={`${formId}-text`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={PLACEHOLDER}
            maxLength={TEXT_MAX_LENGTH}
            className="field-sizing-content min-h-70 w-full resize-none rounded-lg border border-input bg-surface px-4 py-3.5 text-lg leading-7 transition-colors outline-none placeholder:text-text-dim focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </Field>
        {problem === "failed" && <FieldError>Resep belum tersimpan. Periksa internet, lalu coba lagi.</FieldError>}
      </form>
      <StickyBar>
        <Button type="submit" form={formId} size="xl" disabled={saving} className="flex-1">
          <CheckIcon weight="bold" />
          {saving ? "Menyimpan…" : "Simpan"}
        </Button>
      </StickyBar>
    </Page>
  )
}
