import { createRootRoute, Outlet, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { callApi } from "../api.ts"
import { NameScreen } from "../components/NameScreen.tsx"
import { displayName } from "../greeting.ts"
import { googleFirstName } from "../identity.ts"

export const Route = createRootRoute({
  // `?nama=true` reopens "Mau dipanggil apa?" over the current page, so the phone's back button closes it.
  validateSearch: (search: { readonly nama?: unknown }): { nama?: true } => (search.nama === true ? { nama: true } : {}),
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
      <main inert={open} className="mx-auto min-h-dvh max-w-160 px-5 pt-14">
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
