import { createRootRoute, Outlet } from "@tanstack/react-router"

export const Route = createRootRoute({
  component: () => (
    <main className="mx-auto min-h-dvh max-w-160 px-5 pt-14">
      <Outlet />
    </main>
  )
})
