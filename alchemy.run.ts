// The whole deployment: one Worker (the Vite SPA plus src/server/worker.ts), its D1 and its R2 bucket.
//
// - `alchemy dev`: local simulators and local state; no Cloudflare login, no Access.
// - stage `prod`: the live Worker. It only reads the dashboard-managed Access app's AUD; the family
//   email list and Google sign-in stay in the dashboard, out of this repo.
// There are no other stages (no per-PR previews for now).
import { Access, CloudflareEnvironment, D1, providers, R2, state, Website, Workers } from "@alchemy.run/cloudflare"
import { AlchemyContext, localState, RemovalPolicy, Stack, Stage } from "alchemy"
import { Effect, Layer } from "effect"
import { ACCOUNT_ID, COMPATIBILITY_DATE, LOCAL_COMPATIBILITY_DATE, PROD_ACCESS_APP_ID } from "./src/infra/constants.ts"
import { workerEnv } from "./src/infra/workerEnv.ts"

// `AlchemyContext.dev` is set by the CLI operation itself (true only under
// `alchemy dev`); the ALCHEMY_DEV env var is never trusted for this.
const isDev = Effect.map(AlchemyContext, (context) => context.dev)

export default Stack(
  "RecipeBox",
  {
    providers: providers(),
    state: Layer.unwrap(Effect.map(isDev, (dev) => (dev ? localState() : state({ accountId: ACCOUNT_ID }))))
  },
  Effect.gen(function*() {
    const dev = yield* isDev
    const isProd = (yield* Stage) === "prod"
    if (dev && isProd) return yield* Effect.die("alchemy dev must never run against the prod stage")
    if (!dev && !isProd) return yield* Effect.die("Only `alchemy dev` and the prod stage exist")
    if (!dev) {
      const { accountId } = yield* yield* CloudflareEnvironment
      if (accountId !== ACCOUNT_ID) return yield* Effect.die(`Refusing to deploy to Cloudflare account ${accountId}`)
      if (PROD_ACCESS_APP_ID === "") return yield* Effect.die("Set PROD_ACCESS_APP_ID before deploying prod")
    }

    // Named only in prod, so a dev run can never touch the prod database or bucket.
    const db = yield* (isProd ? D1.Database("DB", { migrations: "./migrations", name: "recipe-box" }) : D1.Database("DB", { migrations: "./migrations" }))
      .pipe(RemovalPolicy.protect(isProd))
    // Private (no r2.dev URL): photos are served only through the authenticated API.
    const photos = yield* (isProd ? R2.Bucket("Photos", { name: "recipe-box-photos" }) : R2.Bucket("Photos")).pipe(
      RemovalPolicy.protect(isProd)
    )

    const shared = {
      main: "src/server/worker.ts",
      compatibility: { date: dev ? LOCAL_COMPATIBILITY_DATE : COMPATIBILITY_DATE },
      assets: { notFoundHandling: "single-page-application" as const, runWorkerFirst: ["/api/*"] }
    }

    if (dev) {
      const web = yield* Website.Vite("Website", { ...shared, env: workerEnv({ dev: true, db, photos }) })
      return { url: web.url }
    }

    // Read-only: the dashboard keeps owning this app's hostnames, policy and IdP.
    const access = Access.Application.lookup({ applicationId: PROD_ACCESS_APP_ID })
    const web = yield* Website.Vite("Website", {
      ...shared,
      name: "recipe-box",
      env: workerEnv({ dev: false, db, photos, aud: access.aud, ai: Workers.AI() })
    }).pipe(RemovalPolicy.protect(true))
    return { url: web.url }
  })
)
