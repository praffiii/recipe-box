import { getRouteApi, Link } from "@tanstack/react-router"
import { displayName, greeting } from "../greeting.ts"
import { cn } from "@/lib/utils"

const root = getRouteApi("__root__")

/** "Selamat sore, Mama 👋". Tapping the name reopens "Mau dipanggil apa?". */
export function Greeting({ className }: { readonly className?: string }) {
  const { me, hour } = root.useLoaderData()
  return (
    <p className={cn("text-[17px] font-medium text-text-muted", className)}>
      {greeting(hour)},{" "}
      <Link to="." search={{ nama: true }} className="font-semibold text-text-primary underline decoration-text-dim decoration-dotted underline-offset-4">
        {displayName(me)}
      </Link>{" "}
      👋
    </p>
  )
}
