import { CameraIcon, CameraSlashIcon, PencilSimpleIcon, SparkleIcon, WarningIcon, XIcon } from "@phosphor-icons/react"
import { createFileRoute, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { useRef, useState } from "react"
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react"
import { callApi } from "../../api.ts"
import { EmptyState } from "../../components/EmptyState.tsx"
import { Page } from "../../components/Page.tsx"
import { FileImage, newPhotos } from "../../components/PhotoField.tsx"
import { RecipeForm } from "../../components/RecipeForm.tsx"
import { StickyBar } from "../../components/StickyBar.tsx"
import { Button } from "../../components/ui/button.tsx"
import { joinReadings, move, takePicked, toDataUrl } from "../../fromPhotos.ts"
import type { Reading } from "../../fromPhotos.ts"
import { shrinkPhoto } from "../../lib/shrinkPhoto.ts"
import { cn } from "@/lib/utils"

// "Dari foto": Foto resep (7a) → Membaca foto (4) → Cek hasil foto (6), or Tulisannya kurang kebaca (11c).
// Nothing is stored until the person saves the checked form.
export const Route = createFileRoute("/resep/foto")({ component: FromPhotos })

interface PickedPage {
  readonly key: string
  readonly file: File
}

type Step =
  | { readonly kind: "pick" }
  | { readonly kind: "reading"; readonly at: number; readonly read: ReadonlyArray<Reading> }
  | { readonly kind: "unreadable" }
  | { readonly kind: "failed" }
  | { readonly kind: "check"; readonly reading: Reading }

function FromPhotos() {
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  const [pages, setPages] = useState<ReadonlyArray<PickedPage>>(() => takePicked().map((file) => ({ key: crypto.randomUUID(), file })))
  const [step, setStep] = useState<Step>({ kind: "pick" })
  const inputRef = useRef<HTMLInputElement>(null)
  // Each reading run gets a number; Batal starts a new one, so a late reply from the old run is ignored.
  const run = useRef(0)

  const leave = () => (canGoBack ? router.history.back() : void navigate({ to: "/" }))
  const pickMore = () => inputRef.current?.click()

  const read = async () => {
    const thisRun = ++run.current
    const readings: Array<Reading> = []
    setStep({ kind: "reading", at: 0, read: [] })
    try {
      for (const [at, page] of pages.entries()) {
        if (run.current !== thisRun) return
        setStep({ kind: "reading", at, read: [...readings] })
        const photo = await toDataUrl(await shrinkPhoto(page.file))
        readings.push(await callApi((client) => client.read.photo({ payload: { photo } })))
      }
      if (run.current !== thisRun) return
      const reading = joinReadings(readings)
      setStep(reading.title === "" && reading.text === "" ? { kind: "unreadable" } : { kind: "check", reading })
    } catch {
      if (run.current === thisRun) setStep({ kind: "failed" })
    }
  }

  const picker = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      multiple
      hidden
      onChange={(event) => {
        const files = [...(event.target.files ?? [])]
        if (files.length > 0) {
          setPages((current) => [...current, ...files.map((file) => ({ key: crypto.randomUUID(), file }))])
          setStep({ kind: "pick" })
        }
        event.target.value = ""
      }}
    />
  )

  switch (step.kind) {
    case "check":
      return (
        <RecipeForm
          heading="Cek hasil foto"
          initial={{ ...step.reading, photos: newPhotos(pages.map((page) => page.file)) }}
          note={<ReadNote count={pages.length} />}
          onCancel={() => setStep({ kind: "pick" })}
          onSaved={(id) => void navigate({ to: "/resep/$id", params: { id }, replace: true })}
        />
      )
    case "reading":
      return (
        <Reading
          pages={pages}
          at={step.at}
          read={step.read}
          onCancel={() => {
            run.current++
            setStep({ kind: "pick" })
          }}
        />
      )
    case "unreadable":
    case "failed":
      return (
        <Page className="flex flex-col">
          {picker}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/4 mx-auto h-90 w-90 rounded-full bg-warning/14 blur-[70px]" />
          <div className="relative flex min-h-[calc(100dvh-8rem)] items-center">
            {step.kind === "unreadable" ? (
              <EmptyState
                tone="warning"
                icon={<CameraSlashIcon size={40} />}
                title="Tulisannya kurang kebaca"
                body="Coba foto ulang di tempat yang terang, dan pastikan semua tulisan masuk foto."
              >
                <Button
                  type="button"
                  size="xl"
                  onClick={() => {
                    setPages([])
                    pickMore()
                  }}
                >
                  <CameraIcon />
                  Foto ulang
                </Button>
                <TypeItButton onClick={() => setStep({ kind: "check", reading: { title: "", text: "" } })} />
              </EmptyState>
            ) : (
              <EmptyState tone="warning" icon={<WarningIcon size={40} />} title="Belum bisa membaca foto" body="Periksa internet, lalu coba lagi.">
                <Button type="button" size="xl" onClick={() => void read()}>
                  Coba lagi
                </Button>
                <TypeItButton onClick={() => setStep({ kind: "check", reading: { title: "", text: "" } })} />
              </EmptyState>
            )}
          </div>
        </Page>
      )
    case "pick":
      return (
        <Page className="flex flex-col gap-4 pb-36">
          {picker}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center">
            <button type="button" onClick={leave} className="min-h-11 justify-self-start text-[17px] font-medium text-text-muted hover:text-text-primary">
              Batal
            </button>
            <h1 className="text-[17px] font-semibold text-text-primary">Foto resep</h1>
          </div>
          <p className="text-[17px] text-text-muted">Urutkan dari halaman pertama. Resepnya lebih dari 1 halaman? Tambah fotonya.</p>
          <PageGrid pages={pages} onChange={setPages} />
          <button
            type="button"
            onClick={pickMore}
            className="flex items-center gap-3.5 rounded-xl border border-dashed border-ink/20 p-4 text-left transition-colors hover:bg-ink/3"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent-glow/15 text-accent-text">
              <CameraIcon size={24} />
            </span>
            <span className="flex flex-col">
              <span className="text-[17px] font-semibold text-text-primary">{pages.length === 0 ? "Tambah foto" : "Tambah halaman"}</span>
              <span className="text-[15px] text-text-muted">Foto lagi atau pilih dari galeri</span>
            </span>
          </button>
          {pages.length > 1 && <p className="text-sm text-text-dim">Tahan lalu geser foto untuk ubah urutan.</p>}
          <StickyBar>
            <Button type="button" size="xl" disabled={pages.length === 0} onClick={() => void read()} className="flex-1">
              <SparkleIcon weight="bold" />
              Baca resep · {pages.length} foto
            </Button>
          </StickyBar>
        </Page>
      )
  }
}

function TypeItButton({ onClick }: { readonly onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="xl" onClick={onClick} className="font-semibold">
      <PencilSimpleIcon />
      Ketik sendiri saja
    </Button>
  )
}

/** The picked pages, numbered in reading order. Hold one, then drag it to a new place. */
function PageGrid({ pages, onChange }: { readonly pages: ReadonlyArray<PickedPage>; readonly onChange: (pages: ReadonlyArray<PickedPage>) => void }) {
  const [dragging, setDragging] = useState<number | null>(null)
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined)

  const start = (event: ReactPointerEvent<HTMLLIElement>, index: number) => {
    const card = event.currentTarget
    const pointer = event.pointerId
    hold.current = setTimeout(() => {
      card.setPointerCapture(pointer)
      setDragging(index)
    }, 250)
  }
  const over = (event: ReactPointerEvent) => {
    if (dragging === null) return clearTimeout(hold.current)
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-page]")
    const to = Number(target?.dataset.page ?? Number.NaN)
    if (Number.isInteger(to) && to !== dragging) {
      onChange(move(pages, dragging, to))
      setDragging(to)
    }
  }
  const stop = () => {
    clearTimeout(hold.current)
    setDragging(null)
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {pages.map((page, i) => (
        <li
          key={page.key}
          data-page={i}
          onPointerDown={(event) => start(event, i)}
          onPointerMove={over}
          onPointerUp={stop}
          onPointerCancel={stop}
          onContextMenu={(event) => event.preventDefault()}
          className={cn("flex touch-none flex-col gap-2 select-none", dragging === i && "scale-[1.03] opacity-80")}
        >
          <div className="relative">
            <FileImage file={page.file} alt={`Halaman ${i + 1}`} className="aspect-[4/5] w-full rounded-lg border object-cover" />
            <span className="absolute top-2 left-2 flex size-7 items-center justify-center rounded-full bg-linear-to-b from-button-from to-button-to text-sm font-bold text-primary-foreground">
              {i + 1}
            </span>
            <button
              type="button"
              aria-label={`Hapus halaman ${i + 1}`}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => onChange(pages.filter((p) => p !== page))}
              className="absolute top-0 right-0 flex size-11 items-center justify-center"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-bg/70 text-text-primary backdrop-blur-sm">
                <XIcon size={14} weight="bold" />
              </span>
            </button>
          </div>
          <span className="text-[17px] text-text-body">Halaman {i + 1}</span>
        </li>
      ))}
    </ul>
  )
}

/** Screen 4: the photo being read under a moving scan beam, progress per photo, and the text so far. */
function Reading({
  pages,
  at,
  read,
  onCancel
}: {
  readonly pages: ReadonlyArray<PickedPage>
  readonly at: number
  readonly read: ReadonlyArray<Reading>
  readonly onCancel: () => void
}) {
  const page = pages[at]
  const sofar = joinReadings(read)
  return (
    <Page className="flex flex-col gap-4 pb-12">
      <button type="button" onClick={onCancel} className="min-h-11 self-start text-[17px] font-medium text-text-muted hover:text-text-primary">
        Batal
      </button>
      <div className="relative h-60 overflow-hidden rounded-xl border">
        {page !== undefined && <FileImage file={page.file} alt={`Halaman ${at + 1}`} className="size-full object-cover" />}
        <div aria-hidden className="absolute inset-x-0 h-0.5 animate-scan bg-accent-glow shadow-[0_0_24px_6px_color-mix(in_oklab,var(--accent-glow)_55%,transparent)] motion-reduce:hidden" />
      </div>
      <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-[-0.015em] text-text-primary" aria-live="polite">
        <SparkleIcon size={26} className="text-accent-text" />
        Lagi membaca catatan…
      </h1>
      <div className="flex gap-2" aria-hidden>
        {pages.map((p, i) => (
          <span key={p.key} className="h-1 flex-1 overflow-hidden rounded-full bg-ink/12">
            <span className={cn("block h-full rounded-full bg-accent-glow", i < at ? "w-full" : i === at ? "w-1/2 animate-pulse" : "w-0")} />
          </span>
        ))}
      </div>
      <p className="text-[15px] text-text-muted">
        Foto {at + 1} dari {pages.length} · biasanya kurang dari 30 detik
      </p>
      <div className="flex flex-col gap-3 rounded-xl border bg-surface p-4 text-[17px] leading-6 text-text-body">
        {sofar.title !== "" && <p className="font-semibold text-text-primary">{sofar.title}</p>}
        {sofar.text !== "" && <p className="whitespace-pre-wrap">{sofar.text}</p>}
        <div className="flex flex-col gap-2.5" aria-hidden>
          <span className="h-3 w-3/5 animate-pulse rounded-full bg-ink/10" />
          <span className="h-3 w-2/5 animate-pulse rounded-full bg-ink/10" />
          <span className="h-3 w-4/5 animate-pulse rounded-full bg-ink/10" />
        </div>
      </div>
    </Page>
  )
}

/** The amber note at the top of Cek hasil foto (screen 6). */
function ReadNote({ count }: { readonly count: number }): ReactNode {
  return (
    <div className="flex gap-3 rounded-xl border border-warning/35 bg-warning/10 p-4">
      <SparkleIcon size={22} className="mt-0.5 shrink-0 text-warning-text" />
      <div className="flex flex-col gap-0.5">
        <p className="text-[17px] font-semibold text-warning-text">Sudah dibaca dari {count} foto</p>
        <p className="text-[15px] text-text-muted">Cek kata yang kuning. Perbaiki kalau salah, lalu simpan.</p>
      </div>
    </div>
  )
}
