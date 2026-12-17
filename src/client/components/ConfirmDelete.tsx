import { TrashIcon } from "@phosphor-icons/react"
import { useState } from "react"
import { Sheet } from "./Sheet.tsx"
import { Button } from "./ui/button.tsx"

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly title: string
  /** "Delete forever" from Baru dihapus says it cannot be undone. */
  readonly forever: boolean
  /** Rejects when it didn't go through; the sheet then says so and stays open. */
  readonly onConfirm: () => Promise<void>
}

/** Screen 10, "Yakin mau hapus?": the confirm step before a recipe is deleted. */
export function ConfirmDelete({ open, onOpenChange, title, forever, onConfirm }: Props) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const confirm = async () => {
    setBusy(true)
    setFailed(false)
    await onConfirm().then(
      () => onOpenChange(false),
      () => setFailed(true)
    )
    setBusy(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <span className="flex size-14 items-center justify-center rounded-xl border border-danger/35 bg-danger/15 text-danger-text">
        <TrashIcon size={28} />
      </span>
      <Sheet.Title className="text-2xl leading-7.5 font-bold tracking-[-0.015em] break-words">
        {forever ? `Hapus ${title} selamanya?` : `Hapus ${title}?`}
      </Sheet.Title>
      <Sheet.Description className="-mt-1 text-[17px] text-text-muted">
        {forever
          ? "Resep dan fotonya hilang untuk semua orang. Ini tidak bisa dibatalkan."
          : "Resepnya pindah ke \u201cBaru dihapus\u201d. Masih bisa dikembalikan kapan saja."}
      </Sheet.Description>
      {failed && <p className="text-base text-danger-text">Belum terhapus. Periksa internet, lalu coba lagi.</p>}
      <div className="flex flex-col gap-2.5 pt-1">
        <Button
          type="button"
          size="xl"
          disabled={busy}
          onClick={() => void confirm()}
          className="border-danger bg-linear-to-b from-danger-text to-danger text-primary-foreground shadow-none hover:brightness-105"
        >
          {busy ? "Menghapus…" : forever ? "Ya, hapus selamanya" : "Ya, hapus"}
        </Button>
        <Sheet.Close render={<Button type="button" variant="outline" size="xl" className="font-semibold" />}>Jangan</Sheet.Close>
      </div>
    </Sheet>
  )
}
