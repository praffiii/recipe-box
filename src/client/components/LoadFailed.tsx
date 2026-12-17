import { ArrowClockwiseIcon, WarningCircleIcon, WifiSlashIcon } from "@phosphor-icons/react"
import { useRouter } from "@tanstack/react-router"
import { Button } from "./ui/button.tsx"
import { EmptyState } from "./EmptyState.tsx"
import { Page } from "./Page.tsx"

/** Screen 11d, shown when a page can't load: no internet, or the server failed. "Coba lagi" loads it again. */
export function LoadFailed() {
  const router = useRouter()
  const offline = !navigator.onLine
  return (
    <Page className="flex min-h-dvh items-center pb-24">
      <EmptyState
        tone="neutral"
        icon={offline ? <WifiSlashIcon size={42} /> : <WarningCircleIcon size={42} />}
        title={offline ? "Tidak ada internet" : "Ada yang tidak beres"}
        body={offline ? "Resepnya belum bisa dibuka. Cek Wi-Fi atau data HP, lalu coba lagi." : "Resepnya belum bisa dibuka. Coba lagi sebentar lagi."}
      >
        {/* Re-runs the loaders, which also clears the error. */}
        <Button size="xl" className="text-lg" onClick={() => void router.invalidate()}>
          <ArrowClockwiseIcon weight="bold" />
          Coba lagi
        </Button>
      </EmptyState>
    </Page>
  )
}
