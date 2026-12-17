import { createRouter, RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { LoadFailed } from "./components/LoadFailed.tsx"
import { routeTree } from "./routeTree.gen.ts"
import "./styles.css"

const router = createRouter({ routeTree, scrollRestoration: true, defaultErrorComponent: LoadFailed })

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
  interface StaticDataRouteOption {
    /** The page shows the computer's top bar (D1, D2). */
    topBar?: boolean
  }
}

const root = document.getElementById("app")
if (!root) throw new Error("#app is missing from index.html")
createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
)
