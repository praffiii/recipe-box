import { Dialog } from "@base-ui/react/dialog"
import type { ReactNode } from "react"

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly children: ReactNode
}

/**
 * A bottom sheet on phones (screens 7 and 10), a centered dialog from 1024px (D5, the delete confirm).
 * Put a `Sheet.Title` inside; tapping outside or Esc closes it.
 */
export function Sheet({ open, onOpenChange, children }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-bg/65 backdrop-blur-[3px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] max-w-160 flex-col gap-4 overflow-y-auto rounded-t-[22px] border-t bg-surface px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-text-primary outline-none transition-transform duration-250 ease-out data-[ending-style]:translate-y-full data-[starting-style]:translate-y-full lg:top-1/2 lg:bottom-auto lg:w-110 lg:-translate-y-1/2 lg:rounded-xl lg:border lg:p-5 lg:shadow-2xl lg:transition-[opacity,scale] lg:data-[ending-style]:-translate-y-1/2 lg:data-[ending-style]:scale-95 lg:data-[ending-style]:opacity-0 lg:data-[starting-style]:-translate-y-1/2 lg:data-[starting-style]:scale-95 lg:data-[starting-style]:opacity-0">
          <div aria-hidden className="mx-auto h-1 w-10 shrink-0 rounded-full bg-ink/20 lg:hidden" />
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

Sheet.Title = Dialog.Title
Sheet.Description = Dialog.Description
Sheet.Close = Dialog.Close
