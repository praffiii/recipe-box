import { CameraIcon, PencilSimpleIcon } from "@phosphor-icons/react"
import { useNavigate } from "@tanstack/react-router"
import { useRef, useState } from "react"
import type { ReactNode } from "react"
import { handOver } from "../fromPhotos.ts"
import { Sheet } from "./Sheet.tsx"
import { cn } from "@/lib/utils"

/**
 * Screen 7 / D5, Tambah resep: "Dari foto" (the fastest) opens the phone's camera or gallery picker
 * straight from the tap; "Ketik sendiri" opens the empty form. On a computer photos can also be
 * dragged onto the dialog.
 */
export function AddRecipeSheet({ open, onOpenChange }: { readonly open: boolean; readonly onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const openPhotos = (files: ReadonlyArray<File>) => {
    const photos = files.filter((file) => file.type.startsWith("image/"))
    if (photos.length === 0) return
    handOver(photos)
    onOpenChange(false)
    void navigate({ to: "/resep/foto" })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <div
        className={cn("-m-2 flex flex-col gap-3 rounded-xl p-2 transition-colors", dragging && "bg-accent-glow/10 ring-2 ring-accent-glow/50")}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          openPhotos([...event.dataTransfer.files])
        }}
      >
        <Sheet.Title className="text-2xl font-bold tracking-[-0.015em] lg:text-lg">Tambah resep</Sheet.Title>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            openPhotos([...(event.target.files ?? [])])
            event.target.value = ""
          }}
        />
        <Choice
          highlight
          icon={<CameraIcon size={24} weight="bold" />}
          title="Dari foto"
          badge="Paling cepat"
          body={
            <>
              <span className="lg:hidden">Foto catatannya, nanti dibacakan dan diketik otomatis.</span>
              <span className="hidden lg:inline">Pilih foto catatan dari komputer, atau tarik fotonya ke sini.</span>
            </>
          }
          onClick={() => inputRef.current?.click()}
        />
        <Choice
          icon={<PencilSimpleIcon size={24} />}
          title="Ketik sendiri"
          body={
            <>
              <span className="lg:hidden">Tulis resepnya langsung di HP.</span>
              <span className="hidden lg:inline">Tulis resepnya langsung.</span>
            </>
          }
          onClick={() => {
            onOpenChange(false)
            void navigate({ to: "/resep/baru" })
          }}
        />
        <Sheet.Close className="min-h-11 text-[17px] font-medium text-text-muted hover:text-text-primary lg:hidden">Batal</Sheet.Close>
      </div>
    </Sheet>
  )
}

interface ChoiceProps {
  readonly icon: ReactNode
  readonly title: string
  readonly badge?: string
  readonly body: ReactNode
  readonly highlight?: boolean
  readonly onClick: () => void
}

function Choice({ icon, title, badge, body, highlight = false, onClick }: ChoiceProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-4 rounded-xl border p-4 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:p-3",
        highlight ? "border-accent-glow/45 bg-linear-to-b from-accent-glow/18 to-accent-glow/6 hover:from-accent-glow/24" : "bg-surface-2 hover:bg-ink/6"
      )}
    >
      <span
        className={cn(
          "flex size-14 shrink-0 items-center justify-center rounded-xl lg:size-10 lg:rounded-lg",
          highlight ? "bg-linear-to-b from-button-from to-button-to text-primary-foreground" : "bg-ink/8 text-text-primary"
        )}
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-2 text-xl font-bold text-text-primary lg:text-base">
          {title}
          {badge !== undefined && <span className="rounded-md bg-accent-glow/25 px-2 py-0.5 text-xs font-semibold text-accent-text">{badge}</span>}
        </span>
        <span className="text-base text-text-muted lg:text-sm">{body}</span>
      </span>
    </button>
  )
}
