import { CookingPotIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"
import { callApi } from "../api.ts"
import { displayName, greeting } from "../greeting.ts"

// Placeholder home: proves the chain Access check → Worker → D1 → browser. Hari ini replaces it.
export const Route = createFileRoute("/")({
  // The hour is read once per visit, not on every render.
  loader: async () => ({ me: await callApi((client) => client.me.get()), hour: new Date().getHours() }),
  component: Home
})

function Home() {
  const { me, hour } = Route.useLoaderData()
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 text-text-muted">
        <CookingPotIcon size={22} weight="duotone" className="text-accent-text" />
        <span className="font-semibold">Resep Keluarga</span>
      </div>
      <h1 className="text-4xl font-bold tracking-tight">
        {greeting(hour)}, {displayName(me)} 👋
      </h1>
    </div>
  )
}
