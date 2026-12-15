import { CheckIcon } from "@phosphor-icons/react"
import { useId, useState } from "react"
import type { FormEvent } from "react"
import { NAME_MAX_LENGTH } from "../../shared/api.ts"
import { callApi } from "../api.ts"
import { greeting } from "../greeting.ts"
import { useMediaQuery } from "../lib/useMediaQuery.ts"
import { Logo } from "./Logo.tsx"
import { Button } from "./ui/button.tsx"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog.tsx"
import { Field, FieldDescription, FieldError } from "./ui/field.tsx"
import { Input } from "./ui/input.tsx"

interface Props {
  /** Filled into the field: the current name, or the Google first name on the first visit. */
  readonly initialName: string
  readonly hour: number
  readonly onSaved: () => void
  /** Only when changing an existing name; the first visit can't be skipped. */
  readonly onCancel?: (() => void) | undefined
}

const TITLE = "Mau dipanggil apa?"
const DESCRIPTION = "Nama ini muncul di sapaan dan di resep yang kamu tambahkan. Boleh nama panggilan, misalnya Mama atau Oma."

/**
 * Screen 0 / D6, "Mau dipanggil apa?": a full page on phones, a dialog from 1024px.
 * The family sees this name in greetings and in "Ditulis …" on every recipe the person adds.
 */
export function NameScreen({ initialName, hour, onSaved, onCancel }: Props) {
  const desktop = useMediaQuery("(min-width: 1024px)")
  const [value, setValue] = useState(initialName)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const formId = useId()
  const name = value.trim()

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (name === "" || saving) return
    setSaving(true)
    setFailed(false)
    try {
      await callApi((client) => client.me.setName({ payload: { name } }))
      onSaved()
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  const field = (
    <form id={formId} onSubmit={(event) => void save(event)}>
      <Field data-invalid={failed || undefined}>
        <Input
          aria-label={TITLE}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="nickname"
          autoCapitalize="words"
          enterKeyHint="done"
          className="h-14 px-4 text-xl font-medium lg:h-10 lg:px-3 lg:text-base"
        />
        <FieldDescription className="text-[15px] lg:text-sm">
          Nanti tampil: <span className="text-text-body">{greeting(hour)}, {name || "…"} 👋</span>
        </FieldDescription>
        {failed && <FieldError>Nama belum tersimpan. Periksa internet, lalu coba lagi.</FieldError>}
      </Field>
    </form>
  )

  const saveButton = (
    <Button type="submit" form={formId} size={desktop ? "lg" : "xl"} disabled={name === "" || saving} className={desktop ? undefined : "flex-2"}>
      <CheckIcon weight="bold" />
      {saving ? "Menyimpan…" : "Simpan"}
    </Button>
  )

  if (desktop) {
    return (
      <Dialog open onOpenChange={(open) => !open && onCancel?.()} disablePointerDismissal={onCancel === undefined}>
        <DialogContent showCloseButton={false} className="gap-5 p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{TITLE}</DialogTitle>
            <DialogDescription>{DESCRIPTION}</DialogDescription>
          </DialogHeader>
          {field}
          <DialogFooter className="-mx-6 -mb-6 px-6 py-4">
            {onCancel && (
              <Button type="button" variant="outline" size="lg" onClick={onCancel}>
                Batal
              </Button>
            )}
            {saveButton}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  // Phone: a full page with big text for parents, the action pinned above the home indicator.
  return (
    <div role="dialog" aria-modal="true" aria-label={TITLE} className="fixed inset-0 z-50 overflow-y-auto bg-bg">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-55 left-1/2 h-90 w-130 -translate-x-1/2 rounded-full bg-accent-glow/22 blur-[60px]"
      />
      <div className="relative mx-auto flex max-w-160 flex-col gap-8 px-5 pt-[calc(env(safe-area-inset-top)+4.5rem)] pb-36">
        <div className="flex justify-center">
          <Logo />
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-text-primary">{TITLE}</h1>
          <p className="text-[17px] text-text-muted">{DESCRIPTION}</p>
        </div>
        {field}
      </div>
      <div className="fixed inset-x-0 bottom-0 flex gap-3 border-t bg-bg/82 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-[10px]">
        {onCancel && (
          <Button type="button" variant="outline" size="xl" onClick={onCancel} className="flex-1 font-semibold">
            Batal
          </Button>
        )}
        {saveButton}
      </div>
    </div>
  )
}
