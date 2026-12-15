import type { ReactNode } from "react"

/** The bottom-of-screen action bar on phone screens, kept above the home indicator. */
export function StickyBar({ children }: { readonly children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-bg/82 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-[10px]">
      <div className="mx-auto flex max-w-160 gap-3">{children}</div>
    </div>
  )
}
