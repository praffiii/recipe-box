// The Worker's bindings, as alchemy.run.ts declares them (src/infra/workerEnv.ts).
import type worker from "./worker.ts"

declare global {
  namespace Cloudflare {
    // Types `exports.default` from `cloudflare:workers` in the Worker tests.
    interface GlobalProps {
      mainModule: { default: typeof worker }
    }
    interface Env {
      readonly DB: D1Database
      /** The private bucket of recipe photos; read only through the authenticated API. */
      readonly PHOTOS: R2Bucket
      readonly ACCESS_TEAM_DOMAIN: string
      readonly ACCESS_AUD: string
      /** Set only under `alchemy dev` and in the Worker test project. */
      readonly ACCESS_DEV_BYPASS?: string
      /** Bound on the deployed Worker (`Workers.AI()`); absent under `alchemy dev`. */
      readonly AI?: Ai
      /** "true" under `alchemy dev` and in the Worker tests: photos are read by a fake, not Workers AI. */
      readonly AI_FAKE?: string
    }
  }
}
