import { createRootRoute, Outlet, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { callApi } from "../api.ts"
import { NameScreen } from "../components/NameScreen.tsx"
import { displayName } from "../greeting.ts"
import { googleFirstName } from "../identity.ts"

export const Route = createRootRoute({
  // `?nama=true` reopens "Mau dipanggil apa?" over the current page, so the phone's back button closes it.
  validateSearch: (search: { readonly nama?: unknown }): { nama?: true } => (search.nama === true ? { nama: true } : {}),
  // Loaded once; saving a name calls router.invalidate(). Searching on home must not refetch it.
  staleTime: Number.POSITIVE_INFINITY,
  loader: async () => {
    const me = await callApi((client) => client.me.get())
    return {
      me,
      // Read once per load, not on every render.
      hour: new Date().getHours(),
      // Before they pick a name, suggest the Google first name, else the part of the email before @.
      initialName: me.name ?? (await googleFirstName()) ?? displayName(me)
    }
  },
  component: Root
})

function Root() {
  const { me, hour, initialName } = Route.useLoaderData()
  const { nama } = Route.useSearch()
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  // The first visit has no name yet: nothing else shows until they pick one.
  const firstVisit = me.name === null
  const open = firstVisit || nama === true

  const close = () => {
    if (canGoBack) router.history.back()
    else void navigate({ to: ".", search: {}, replace: true })
  }

  return (
    <>
      {/* The soft violet glow at the top of every screen. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-100 overflow-hidden">
        <div className="absolute -top-55 left-1/2 h-90 w-130 -translate-x-1/2 rounded-full bg-accent-glow/22 blur-[60px]" />
      </div>
      <main inert={open} className="relative mx-auto min-h-dvh max-w-160 px-5 pt-14">
        <Outlet />
      </main>
      {open && (
        <NameScreen
          initialName={initialName}
          hour={hour}
          onCancel={firstVisit ? undefined : close}
          onSaved={() => {
            if (!firstVisit) close()
            void router.invalidate()
          }}
        />
      )}
    </>
  )
}
