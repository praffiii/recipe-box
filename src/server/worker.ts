import { env } from "cloudflare:workers"
import { Context, Effect, Layer } from "effect"
import { FindMyWay, HttpRouter, HttpServer, HttpServerResponse } from "effect/http"
import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../shared/api.ts"
import { readAccessConfig, verifyAccess } from "./access.ts"
import { MeLive } from "./api/me.ts"
import { DeletedLive, RecipesLive } from "./api/recipes.ts"
import { CurrentUser } from "./CurrentUser.ts"
import { D1Live } from "./db/Db.ts"
import { Photos } from "./photos/Photos.ts"

// Unknown API routes answer JSON like every other API response.
const NotFoundLive = HttpRouter.add(
  "*",
  "/*",
  Effect.succeed(HttpServerResponse.jsonUnsafe({ error: "NotFound" }, { status: 404 }))
)

const AppLive = Layer.mergeAll(HttpApiBuilder.layer(Api), NotFoundLive).pipe(
  Layer.provide([MeLive, RecipesLive, DeletedLive]),
  Layer.provide([D1Live(env.DB), Photos.layer(env.PHOTOS)]),
  Layer.provide(HttpServer.layerServices)
)

// Built once at module scope (Effect's Workers guidance): bindings come from
// `cloudflare:workers`, and no request-time I/O happens during layer build.
const api = HttpRouter.toWebHandler(AppLive, { routerConfig: FindMyWay.strictConfig })

export default {
  // Every request that reaches the Worker (the /api/* routes) must carry a valid
  // Access JWT, so traffic that somehow bypasses Access is still rejected.
  async fetch(request, workerEnv) {
    const email = await verifyAccess(request, readAccessConfig(workerEnv))
    if (email === undefined) return Response.json({ error: "Unauthorized" }, { status: 401 })
    return api.handler(request, Context.make(CurrentUser, { email }))
  }
} satisfies ExportedHandler<Cloudflare.Env>
