// Vitest setup for the Worker projects: migrate the miniflare D1 before any test runs,
// using the same SQL files Alchemy applies to D1 on deploy.
import { env } from "cloudflare:workers"
import { applyD1Migrations } from "cloudflare:test"
import { Schema } from "effect"

// TEST_MIGRATIONS exists only in the Vitest miniflare bindings (vitest.config.ts), so it is
// decoded here instead of widening Cloudflare.Env for production code.
const TestBindings = Schema.Struct({
  TEST_MIGRATIONS: Schema.mutable(
    Schema.Array(Schema.Struct({ name: Schema.String, queries: Schema.mutable(Schema.Array(Schema.String)) }))
  )
})

const { TEST_MIGRATIONS } = Schema.decodeUnknownSync(TestBindings)(env)

await applyD1Migrations(env.DB, TEST_MIGRATIONS)
