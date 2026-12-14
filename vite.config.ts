import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// Alchemy appends its own Cloudflare plugin when it builds or serves this config.
// The router plugin must come before react().
export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      routesDirectory: "./src/client/routes",
      generatedRouteTree: "./src/client/routeTree.gen.ts"
    }),
    react(),
    tailwindcss()
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src/client", import.meta.url)) } }
})
