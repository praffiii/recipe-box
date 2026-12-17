import type { ReactNode } from "react"

interface Props {
  readonly icon: ReactNode
  readonly title: string
  readonly body: string
  /** The buttons under the text, if any. */
  readonly children?: ReactNode
}

/** Screens 11a–d: a big icon, a title, one line of help, and what to do next. */
export function EmptyState({ icon, title, body, children }: Props) {
  return (
    <div className="flex w-full flex-col items-center gap-3.5 text-center">
      <div className="mb-1 flex size-22 items-center justify-center rounded-3xl border border-accent-glow/35 bg-linear-to-b from-accent-glow/28 to-accent-glow/10 text-accent-text">
        {icon}
      </div>
      <h2 className="text-[26px] leading-8 font-bold tracking-[-0.015em] break-words text-text-primary">{title}</h2>
      <p className="text-[17px] text-text-muted">{body}</p>
      {children !== undefined && <div className="mt-3.5 flex w-full flex-col gap-2.5">{children}</div>}
    </div>
  )
}
