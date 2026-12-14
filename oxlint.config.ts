import cloudflare from "@cloudflare/oxlint-config"
import { defineConfig } from "oxlint"

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [...cloudflare.ignorePatterns, ".alchemy/**", "dist/**", "src/client/routeTree.gen.ts"],
  rules: {
    // The codebase writes one-line guard clauses (`if (!token) return undefined`) throughout.
    "eslint/curly": "off",
    // Misreads Effect's `Effect.catch(...)` operator as a promise chain.
    "unicorn/prefer-top-level-await": "off"
  }
})
