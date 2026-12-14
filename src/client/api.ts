import { Effect } from "effect"
import { FetchHttpClient } from "effect/http"
import { HttpApiClient } from "effect/http-api"
import { Api } from "../shared/api.ts"

/** Runs one call against the Worker's API with the typed client derived from the shared contract. */
export const callApi = <A, E>(call: (client: HttpApiClient.ForApi<typeof Api>) => Effect.Effect<A, E>) =>
  Effect.runPromise(HttpApiClient.make(Api).pipe(Effect.flatMap(call), Effect.provide(FetchHttpClient.layer)))
