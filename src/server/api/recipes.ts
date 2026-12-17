import { Effect } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { SqlClient } from "effect/sql"
import { Api, Recipe, RecipeNotFound, RecipeSummary } from "../../shared/api.ts"
import { CurrentUser } from "../CurrentUser.ts"

// The byline: the author's chosen name, or the email part before @ until they pick one.
// Joined at read time, so a new name shows on old recipes too.
const AUTHOR = "coalesce(m.name, substr(r.created_by, 1, instr(r.created_by, '@') - 1))"


export const RecipesLive = HttpApiBuilder.group(Api, "recipes", (handlers) =>
  Effect.gen(function*() {
    const sql = yield* SqlClient.SqlClient
    const author = sql.literal(AUTHOR)
    return handlers
      .handle("list", ({ query: { q } }) => {
        // A plain text match; `%`, `_` and `\` in the search are literal.
        const pattern = `%${(q ?? "").trim().replaceAll(/[\\%_]/g, (c) => `\\${c}`)}%`
        return sql<RecipeSummary>`select r.id, r.title, ${author} as author
          from recipe r left join member m on m.email = r.created_by
          where r.deleted_at is null
            and (r.title like ${pattern} escape '\\' or r.text like ${pattern} escape '\\')
          order by r.created_at desc`.pipe(
          Effect.map((rows) => rows.map((row) => new RecipeSummary(row))),
          Effect.orDie
        )
      })
      .handle("create", ({ payload: { title, text } }) =>
        Effect.gen(function*() {
          const { email } = yield* CurrentUser
          const id = crypto.randomUUID()
          yield* sql`insert into recipe (id, title, text, created_by) values (${id}, ${title}, ${text}, ${email})`
          return { id }
        }).pipe(Effect.orDie))
      .handle("get", ({ params: { id } }) =>
        Effect.gen(function*() {
          const rows = yield* sql<Recipe>`select r.id, r.title, r.text, r.created_at, ${author} as author
            from recipe r left join member m on m.email = r.created_by
            where r.id = ${id} and r.deleted_at is null`.pipe(Effect.orDie)
          const row = rows[0]
          if (row === undefined) return yield* Effect.fail(new RecipeNotFound())
          return new Recipe(row)
        }))
      .handle("update", ({ params: { id }, payload: { title, text } }) =>
        Effect.gen(function*() {
          const rows = yield* sql<{ readonly id: string }>`update recipe set title = ${title}, text = ${text}
            where id = ${id} and deleted_at is null returning id`.pipe(Effect.orDie)
          if (rows.length === 0) return yield* Effect.fail(new RecipeNotFound())
        }))
  }))
