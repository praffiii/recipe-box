import { Effect } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { SqlClient } from "effect/sql"
import { Api, Me } from "../../shared/api.ts"
import { CurrentUser } from "../CurrentUser.ts"

// SqlClient is captured at layer build; CurrentUser comes with each request.
export const MeLive = HttpApiBuilder.group(Api, "me", (handlers) =>
  Effect.gen(function*() {
    const sql = yield* SqlClient.SqlClient
    return handlers
      .handle("get", () =>
        Effect.gen(function*() {
          const { email } = yield* CurrentUser
          const rows = yield* sql<{ readonly name: string }>`select name from member where email = ${email}`
          return new Me({ email, name: rows[0]?.name ?? null })
        }).pipe(Effect.orDie))
      .handle("setName", ({ payload: { name } }) =>
        Effect.gen(function*() {
          const { email } = yield* CurrentUser
          yield* sql`insert into member (email, name) values (${email}, ${name})
            on conflict (email) do update set name = excluded.name`
          return new Me({ email, name })
        }).pipe(Effect.orDie))
  }))
