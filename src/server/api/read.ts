import { Effect } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../shared/api.ts"
import { Reader } from "../ai/Reader.ts"

export const ReadLive = HttpApiBuilder.group(Api, "read", (handlers) =>
  Effect.gen(function*() {
    const reader = yield* Reader
    return handlers.handle("photo", ({ payload: { photo } }) => reader.read(photo))
  }))
