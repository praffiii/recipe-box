import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin"
import { configDefaults, defineConfig } from "vitest/config"
import { ACCESS_TEAM_DOMAIN, COMPATIBILITY_DATE } from "./src/infra/constants.ts"

// Applied to each Worker project's miniflare D1 by src/server/db/migrations.setup.ts.
const migrations = await readD1Migrations("./migrations")
const setupFiles = ["./src/server/db/migrations.setup.ts"]

// The Worker as alchemy.run.ts deploys it: same entry, compatibility settings, D1 and R2 bindings.
const worker = {
  main: "./src/server/worker.ts",
  miniflare: { compatibilityDate: COMPATIBILITY_DATE, compatibilityFlags: ["nodejs_compat"], d1Databases: ["DB"], r2Buckets: ["PHOTOS"] }
}

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [
          cloudflareTest({
            main: worker.main,
            miniflare: {
              ...worker.miniflare,
              bindings: { ACCESS_TEAM_DOMAIN, ACCESS_AUD: "test-aud", ACCESS_DEV_BYPASS: "true", AI_FAKE: "true", TEST_MIGRATIONS: migrations }
            }
          })
        ],
        test: {
          name: "worker",
          // The first request per file boots workerd and builds the Effect layers.
          testTimeout: 30_000,
          setupFiles,
          include: ["src/server/**/*.test.ts"],
          exclude: [...configDefaults.exclude, "**/*.guarded.test.ts"]
        }
      },
      {
        plugins: [
          cloudflareTest({
            main: worker.main,
            // Explicit, so the bypass is off here whatever the other project sets.
            miniflare: {
              ...worker.miniflare,
              bindings: { ACCESS_DEV_BYPASS: "false", ACCESS_TEAM_DOMAIN: "", ACCESS_AUD: "", AI_FAKE: "true", TEST_MIGRATIONS: migrations }
            }
          })
        ],
        test: { name: "worker-guarded", include: ["src/server/**/*.guarded.test.ts"], testTimeout: 30_000, setupFiles }
      },
      {
        test: { name: "client", include: ["src/client/**/*.test.ts", "src/shared/**/*.test.ts", "src/infra/**/*.test.ts"], environment: "node" }
      }
    ]
  }
})
