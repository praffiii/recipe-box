import { CheckIcon, TrashIcon } from "@phosphor-icons/react"
import { Effect } from "effect"
import { useId, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { TEXT_MAX_LENGTH, TITLE_MAX_LENGTH } from "../../shared/api.ts"
import { callApi } from "../api.ts"
import { shrinkPhoto } from "../lib/shrinkPhoto.ts"
import { Page } from "./Page.tsx"
import { newPhotos, PhotoField } from "./PhotoField.tsx"
import type { FormPhoto } from "./PhotoField.tsx"
import { StickyBar } from "./StickyBar.tsx"
import { Button } from "./ui/button.tsx"
import { Field, FieldDescription, FieldError, FieldLabel } from "./ui/field.tsx"
import { Input } from "./ui/input.tsx"

const PLACEHOLDER = "Bahan:\n- 1 kg daging sapi\n- 2 btr kelapa, ambil santannya\n\nCara:\n1. Tumis bumbu halus\n2. …"

interface Props {
  /** The top bar's title: "Resep baru", "Ubah resep" or "Cek hasil foto". */
  readonly heading: string
  readonly initial: { readonly title: string; readonly text: string; readonly photos: ReadonlyArray<FormPhoto> }
  /** Set when editing a saved recipe; without it, saving adds a new recipe. */
  readonly recipeId?: string | undefined
  /** Shown above the form, e.g. the "Sudah dibaca dari 2 foto" note on Cek hasil foto. */
  readonly note?: ReactNode
  /** Only when editing: shows "Hapus resep" at the bottom. */
  readonly onDelete?: (() => void) | undefined
  readonly onCancel: () => void
  readonly onSaved: (id: string) => void
}

/**
 * The recipe form behind Resep baru (7b), Ubah resep (5) and Cek hasil foto (6). Only the title is
 * required. Saving writes the text, erases removed photos, then uploads new ones shrunk on the phone.
 */
export function RecipeForm({ heading, initial, recipeId, note, onDelete, onCancel, onSaved }: Props) {
  const [title, setTitle] = useState(initial.title)
  const [text, setText] = useState(initial.text)
  const [photos, setPhotos] = useState(initial.photos)
  // Saved photos the person removed; erased when they tap Simpan, so Batal keeps them.
  const [removed, setRemoved] = useState<ReadonlyArray<string>>([])
  // A new recipe exists once its first save got through, even if a photo upload then failed.
  const [savedId, setSavedId] = useState(recipeId)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<"no-title" | "failed" | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const formId = useId()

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
      const payload = { title: title.trim(), text: text.trim() }
      let id = savedId
      if (id === undefined) {
        id = (await callApi((client) => client.recipes.create({ payload }))).id
        setSavedId(id)
      } else {
        const existing = id
        await callApi((client) => client.recipes.update({ params: { id: existing }, payload }))
      }
      for (const photoId of removed) {
        await callApi((client) =>
          client.recipes.removePhoto({ params: { id: photoId } }).pipe(Effect.catchTag("PhotoNotFound", () => Effect.void))
        )
      }
      setRemoved([])
      // One at a time, in order, so photos keep the order they were added in.
      for (const photo of photos) {
        if (photo.kind === "saved") continue
        const recipe = id
        const bytes = new Uint8Array(await (await shrinkPhoto(photo.file)).arrayBuffer())
        const uploaded = await callApi((client) => client.recipes.addPhoto({ params: { id: recipe }, payload: bytes }))
        setPhotos((current) => current.map((p) => (p === photo ? { kind: "saved", id: uploaded.id } : p)))
      }
      onSaved(id)
    } catch {
      setProblem("failed")
      setSaving(false)
    }
  }

  return (
    <Page className="flex flex-col gap-4 pb-36">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center">
        <button type="button" onClick={onCancel} className="min-h-11 justify-self-start text-[17px] font-medium text-text-muted hover:text-text-primary">
          Batal
        </button>
        <h1 className="text-[17px] font-semibold text-text-primary">{heading}</h1>
      </div>
      {note}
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
        <PhotoField
          photos={photos}
          onAdd={(files) => setPhotos((current) => [...current, ...newPhotos(files)])}
          onRemove={(photo) => {
            setPhotos((current) => current.filter((p) => p !== photo))
            if (photo.kind === "saved") setRemoved((current) => [...current, photo.id])
          }}
        />
        {problem === "failed" && <FieldError>Resep belum tersimpan. Periksa internet, lalu coba lagi.</FieldError>}
      </form>
      {onDelete !== undefined && (
        <div className="mt-2 flex flex-col gap-3 border-t pt-6">
          <Button type="button" variant="destructive" size="xl" onClick={onDelete} className="border-danger/35 text-lg font-semibold text-danger-text">
            <TrashIcon />
            Hapus resep
          </Button>
          <p className="text-center text-[15px] text-text-muted">Masuk ke &ldquo;Baru dihapus&rdquo;. Masih bisa dikembalikan.</p>
        </div>
      )}
      <StickyBar>
        <Button type="submit" form={formId} size="xl" disabled={saving} className="flex-1">
          <CheckIcon weight="bold" />
          {saving ? "Menyimpan…" : "Simpan"}
        </Button>
      </StickyBar>
    </Page>
  )
}
