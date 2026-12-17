import { CheckIcon, TrashIcon } from "@phosphor-icons/react"
import { Effect } from "effect"
import { useId, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { TEXT_MAX_LENGTH, TITLE_MAX_LENGTH } from "../../shared/api.ts"
import { callApi } from "../api.ts"
import { useDesktop } from "../lib/useMediaQuery.ts"
import { shrinkPhoto } from "../lib/shrinkPhoto.ts"
import { Page } from "./Page.tsx"
import { newPhotos, PhotoField, PhotoImage } from "./PhotoField.tsx"
import type { FormPhoto } from "./PhotoField.tsx"
import { RecipeTextBox } from "./RecipeTextBox.tsx"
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
  const desktop = useDesktop()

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

  const cancel = (
    <button type="button" onClick={onCancel} className="min-h-11 justify-self-start text-[17px] font-medium text-text-muted hover:text-text-primary">
      Batal
    </button>
  )
  const fields = (
    <>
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
          <RecipeTextBox id={`${formId}-text`} value={text} onChange={setText} placeholder={PLACEHOLDER} maxLength={TEXT_MAX_LENGTH} />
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
    </>
  )

  // D4: the photos on the left to check the text against the handwriting, the form on the right, Simpan in the top bar.
  if (desktop) {
    return (
      <>
        <div className="sticky top-0 z-20 border-b bg-bg/82 backdrop-blur-[10px]">
          <div className="mx-auto grid h-17 max-w-300 grid-cols-[1fr_auto_1fr] items-center px-10">
            {cancel}
            <h1 className="text-[17px] font-semibold text-text-primary">{heading}</h1>
            <Button type="submit" form={formId} size="lg" disabled={saving} className="h-10 justify-self-end px-4 text-[15px] font-semibold">
              <CheckIcon weight="bold" />
              {saving ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </div>
        <main className="mx-auto max-w-300 px-10 pt-8 pb-20">
          {photos.length === 0 ? (
            <div className="mx-auto flex max-w-160 flex-col gap-4">{fields}</div>
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,560px)] gap-12">
              <PhotoPreview photos={photos} />
              <div className="flex flex-col gap-4">{fields}</div>
            </div>
          )}
        </main>
      </>
    )
  }

  return (
    <Page className="flex flex-col gap-4 pb-36">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center">
        {cancel}
        <h1 className="text-[17px] font-semibold text-text-primary">{heading}</h1>
      </div>
      {fields}
      <StickyBar>
        <Button type="submit" form={formId} size="xl" disabled={saving} className="flex-1">
          <CheckIcon weight="bold" />
          {saving ? "Menyimpan…" : "Simpan"}
        </Button>
      </StickyBar>
    </Page>
  )
}

/** The photos beside the form on a computer: one large, the others as thumbnails to switch to. */
function PhotoPreview({ photos }: { readonly photos: ReadonlyArray<FormPhoto> }) {
  const [chosen, setChosen] = useState(0)
  const shown = Math.min(chosen, photos.length - 1)
  const photo = photos[shown]
  if (photo === undefined) return null
  return (
    <div className="sticky top-25 flex flex-col gap-3 self-start">
      <p className="flex justify-between text-sm">
        <span className="font-semibold text-text-primary">Catatan asli</span>
        {photos.length > 1 && (
          <span className="text-text-muted">
            Halaman {shown + 1} dari {photos.length}
          </span>
        )}
      </p>
      <PhotoImage photo={photo} alt={`Foto ${shown + 1}`} className="max-h-[calc(100dvh-14rem)] w-full rounded-xl border bg-surface object-contain" />
      {photos.length > 1 && (
        <div className="flex gap-2.5">
          {photos.map((p, i) => (
            <button
              key={p.kind === "saved" ? p.id : p.key}
              type="button"
              aria-label={`Lihat foto ${i + 1}`}
              aria-pressed={i === shown}
              onClick={() => setChosen(i)}
              className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <PhotoImage photo={p} alt="" className={`h-16 w-12 rounded-md border-2 object-cover ${i === shown ? "border-accent-glow" : "border-transparent opacity-70"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
