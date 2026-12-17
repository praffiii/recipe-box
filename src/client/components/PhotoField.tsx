import { CameraIcon, PlusIcon, XIcon } from "@phosphor-icons/react"
import { useEffect, useId, useRef } from "react"
import { photoUrl } from "../../shared/api.ts"

/** A photo on the form: already saved on the recipe, or picked on this phone and not uploaded yet. */
export type FormPhoto = { readonly kind: "saved"; readonly id: string } | { readonly kind: "new"; readonly key: string; readonly file: File }

export const newPhotos = (files: Iterable<File>): ReadonlyArray<FormPhoto> =>
  [...files].map((file) => ({ kind: "new", key: crypto.randomUUID(), file }))

interface Props {
  readonly photos: ReadonlyArray<FormPhoto>
  readonly onAdd: (files: ReadonlyArray<File>) => void
  readonly onRemove: (photo: FormPhoto) => void
}

/**
 * The Foto part of the recipe form. With no photos it is one full-width "Tambah foto" card (7b);
 * after that, a row of thumbnails with ✕ and a "Tambah" tile (screen 5).
 */
export function PhotoField({ photos, onAdd, onRemove }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const labelId = useId()
  const pick = () => inputRef.current?.click()

  return (
    <section aria-labelledby={labelId} className="flex flex-col gap-2">
      <h2 id={labelId} className="text-base font-semibold text-text-primary">
        Foto
      </h2>
      <p className="-mt-1 text-[15px] text-text-muted">Foto catatan atau foto masakannya.</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          if (event.target.files !== null && event.target.files.length > 0) onAdd([...event.target.files])
          // Picking the same photo again must fire again.
          event.target.value = ""
        }}
      />
      {photos.length === 0 ? (
        <button
          type="button"
          onClick={pick}
          className="flex items-center gap-3.5 rounded-xl border border-dashed border-ink/20 p-4 text-left transition-colors hover:bg-ink/3"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent-glow/15 text-accent-text">
            <CameraIcon size={24} />
          </span>
          <span className="flex flex-col">
            <span className="text-[17px] font-semibold text-text-primary">Tambah foto</span>
            <span className="text-[15px] text-text-muted">Foto lagi atau pilih dari galeri</span>
          </span>
        </button>
      ) : (
        <ul className="flex flex-wrap gap-3 pt-1.5">
          {photos.map((photo, i) => (
            <li key={photo.kind === "saved" ? photo.id : photo.key} className="relative">
              <PhotoImage photo={photo} alt={`Foto ${i + 1}`} className="h-26 w-21 rounded-lg border object-cover" />
              <button
                type="button"
                aria-label={`Hapus foto ${i + 1}`}
                onClick={() => onRemove(photo)}
                className="absolute -top-3 -right-3 flex size-9 items-center justify-center"
              >
                <span className="flex size-6 items-center justify-center rounded-full border-2 border-bg bg-text-muted text-bg">
                  <XIcon size={12} weight="bold" />
                </span>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={pick}
              className="flex h-26 w-21 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink/20 text-sm text-text-muted transition-colors hover:bg-ink/3"
            >
              <PlusIcon size={22} />
              Tambah
            </button>
          </li>
        </ul>
      )}
    </section>
  )
}

/** A form photo: a saved one from the bucket, a new one from the picked file. */
export function PhotoImage({ photo, alt, className }: { readonly photo: FormPhoto; readonly alt: string; readonly className: string }) {
  return photo.kind === "saved" ? <img src={photoUrl(photo.id)} alt={alt} className={className} /> : <FileImage file={photo.file} alt={alt} className={className} />
}

/** A picked file shown before upload, through an object URL freed when it goes away. */
export function FileImage({ file, alt, className }: { readonly file: Blob; readonly alt: string; readonly className?: string }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (ref.current !== null) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img ref={ref} alt={alt} className={className} />
}
