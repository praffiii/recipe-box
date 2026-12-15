import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router"
import { Logo } from "../components/Logo.tsx"
import { displayName, greeting } from "../greeting.ts"

const root = getRouteApi("__root__")

// Placeholder home: proves the chain Access check → Worker → D1 → browser. Hari ini replaces it.
export const Route = createFileRoute("/")({ component: Home })

function Home() {
  const { me, hour } = root.useLoaderData()
  return (
    <div className="flex flex-col gap-6">
      <Logo />
      <h1 className="text-4xl font-bold tracking-tight">
        {greeting(hour)},{" "}
        {/* Tapping the name reopens "Mau dipanggil apa?". */}
        <Link to="." search={{ nama: true }} className="underline decoration-text-dim decoration-dotted underline-offset-6">
          {displayName(me)}
        </Link>{" "}
        👋
      </h1>
    </div>
  )
}
