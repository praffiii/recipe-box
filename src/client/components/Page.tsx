import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** The phone column every ordinary screen sits in; photo-first screens draw their own full-screen layout. */
export function Page({ children, className }: { readonly children: ReactNode; readonly className?: string }) {
  return <main className={cn("relative mx-auto min-h-dvh max-w-160 px-5 pt-[calc(env(safe-area-inset-top)+3.5rem)] lg:pt-10", className)}>{children}</main>
}
