import { Effect } from "effect"
import { HttpServerResponse } from "effect/http"
import { HttpApiBuilder } from "effect/http-api"
import { SqlClient } from "effect/sql"
import { Api, DeletedRecipe, PhotoNotFound, PhotoRejected, Recipe, RecipeNotFound, RecipeSummary } from "../../shared/api.ts"
import { snippet } from "../../shared/snippet.ts"
import { CurrentUser } from "../CurrentUser.ts"
import { imageType, PHOTO_MAX_BYTES, Photos } from "../photos/Photos.ts"

// The byline: the author's chosen name, or the email part before @ until they pick one.
// Joined at read time, so a new name shows on old recipes too.
const nameOf = (email: string) => `coalesce(m.name, substr(${email}, 1, instr(${email}, '@') - 1))`
const AUTHOR = nameOf("r.created_by")

/**
 * Saved text keeps the word but drops the `[?word]` marker from "Dari foto": the person checked the
 * text before saving (docs/specs, "Unsure words").
 */
export const checked = (text: string) => text.replaceAll(/\[\?([^\]\n]+)\]/g, "$1")

/** A row whose `favorite` comes from SQLite's `exists (...)`: 0 or 1, as SQLite has no booleans. */
type FavoriteRow<A extends { readonly favorite: boolean }> = Omit<A, "favorite"> & { readonly favorite: 0 | 1 }

/**
 * Days since 1970-01-01 in Asia/Jakarta (UTC+7, no daylight saving), so the whole family sees
 * the same "Resep hari ini", and it changes at midnight in Jakarta.
 */
export const jakartaDay = (now: number) => Math.floor((now + 7 * 3_600_000) / 86_400_000)

/** The first photo of recipe `r`, for its tile. */
const FIRST_PHOTO = "(select p.id from recipe_photo p where p.recipe_id = r.id order by p.position limit 1)"


export const RecipesLive = HttpApiBuilder.group(Api, "recipes", (handlers) =>
  Effect.gen(function*() {
    const sql = yield* SqlClient.SqlClient
    const photos = yield* Photos
    const author = sql.literal(AUTHOR)
    const firstPhoto = sql.literal(FIRST_PHOTO)
    // Whether the signed-in person starred recipe `r`.
    const favorite = (email: string) => sql`exists (select 1 from recipe_favorite f where f.recipe_id = r.id and f.email = ${email})`

    /** The recipe page as `email` sees it, or undefined if it is missing or deleted. */
    const read = (id: string, email: string) =>
      Effect.gen(function*() {
        const rows = yield* sql<FavoriteRow<Omit<Recipe, "photoIds">>>`select r.id, r.title, r.text, r.created_at,
            ${author} as author, ${favorite(email)} as favorite
          from recipe r left join member m on m.email = r.created_by
          where r.id = ${id} and r.deleted_at is null`
        const row = rows[0]
        if (row === undefined) return undefined
        const photoRows = yield* sql<{ readonly id: string }>`select id from recipe_photo where recipe_id = ${id} order by position`
        return new Recipe({ ...row, favorite: row.favorite === 1, photoIds: photoRows.map((photo) => photo.id) })
      }).pipe(Effect.orDie)
    return handlers
      .handle("list", ({ query: { q } }) =>
        Effect.gen(function*() {
          const { email } = yield* CurrentUser
          // A plain text match; `%`, `_` and `\` in the search are literal.
          const pattern = `%${(q ?? "").trim().replaceAll(/[\\%_]/g, (c) => `\\${c}`)}%`
          const rows = yield* sql<FavoriteRow<Omit<RecipeSummary, "snippet">> & { readonly text: string }>`select r.id, r.title,
              r.text, ${author} as author, ${favorite(email)} as favorite, ${firstPhoto} as photo_id
            from recipe r left join member m on m.email = r.created_by
            where r.deleted_at is null
              and (r.title like ${pattern} escape '\\' or r.text like ${pattern} escape '\\')
            order by r.created_at desc`
          return rows.map(({ text, ...row }) =>
            new RecipeSummary({ ...row, favorite: row.favorite === 1, snippet: q === undefined ? null : (snippet(text, q) ?? null) })
          )
        }).pipe(Effect.orDie))
      .handle("create", ({ payload: { title, text } }) =>
        Effect.gen(function*() {
          const { email } = yield* CurrentUser
          const id = crypto.randomUUID()
          yield* sql`insert into recipe (id, title, text, created_by) values (${id}, ${title}, ${checked(text)}, ${email})`
          return { id }
        }).pipe(Effect.orDie))
      .handle("get", ({ params: { id } }) =>
        Effect.gen(function*() {
          const { email } = yield* CurrentUser
          const recipe = yield* read(id, email)
          if (recipe === undefined) return yield* Effect.fail(new RecipeNotFound())
          return recipe
        }))
      .handle("today", () =>
        Effect.gen(function*() {
          const { email } = yield* CurrentUser
          // Only recipes with photos while any has one (the screen is a full-screen photo), else all of them.
          const candidates = yield* sql<{ readonly id: string }>`select r.id from recipe r
            where r.deleted_at is null
              and (exists (select 1 from recipe_photo p where p.recipe_id = r.id)
                or not exists (select 1 from recipe_photo p join recipe x on x.id = p.recipe_id where x.deleted_at is null))
            order by r.created_at, r.id`
          const picked = candidates[jakartaDay(Date.now()) % Math.max(candidates.length, 1)]
          return picked === undefined ? null : ((yield* read(picked.id, email)) ?? null)
        }).pipe(Effect.orDie))
      .handle("addPhoto", ({ params: { id }, payload }) =>
        Effect.gen(function*() {
          const contentType = imageType(payload)
          if (contentType === undefined || payload.byteLength > PHOTO_MAX_BYTES) return yield* Effect.fail(new PhotoRejected())
          const found = yield* sql`select 1 from recipe where id = ${id} and deleted_at is null`.pipe(Effect.orDie)
          if (found.length === 0) return yield* Effect.fail(new RecipeNotFound())
          const photoId = crypto.randomUUID()
          const key = `recipes/${id}/${photoId}`
          // The file first: a row never points at a missing file.
          yield* photos.put(key, payload, contentType)
          yield* sql`insert into recipe_photo (id, recipe_id, r2_key, position)
            values (${photoId}, ${id}, ${key},
              (select coalesce(max(position), -1) + 1 from recipe_photo where recipe_id = ${id}))`.pipe(Effect.orDie)
          return { id: photoId }
        }))
      .handle("removePhoto", ({ params: { id } }) =>
        Effect.gen(function*() {
          const rows = yield* sql<{ readonly r2Key: string }>`delete from recipe_photo where id = ${id} returning r2_key`.pipe(Effect.orDie)
          if (rows.length === 0) return yield* Effect.fail(new PhotoNotFound())
          yield* photos.remove(rows.map((row) => row.r2Key))
        }))
      .handle("photo", ({ params: { id } }) =>
        Effect.gen(function*() {
          const rows = yield* sql<{ readonly r2Key: string }>`select r2_key from recipe_photo where id = ${id}`.pipe(Effect.orDie)
          const key = rows[0]?.r2Key
          const stored = key === undefined ? undefined : yield* photos.get(key)
          if (stored === undefined) return yield* Effect.fail(new PhotoNotFound())
          // A photo id never gets new bytes, so the browser may keep it.
          return HttpServerResponse.raw(stored.body, {
            contentType: stored.contentType,
            headers: { "cache-control": "private, max-age=31536000, immutable" }
          })
        }))
      .handle("setFavorite", ({ params: { id }, payload }) =>
        Effect.gen(function*() {
          const { email } = yield* CurrentUser
          const found = yield* sql`select 1 from recipe where id = ${id} and deleted_at is null`
          if (found.length === 0) return yield* Effect.fail(new RecipeNotFound())
          yield* payload.favorite
            ? sql`insert into recipe_favorite (recipe_id, email) values (${id}, ${email}) on conflict do nothing`
            : sql`delete from recipe_favorite where recipe_id = ${id} and email = ${email}`
        }).pipe(Effect.catchTag("SqlError", Effect.die)))
      .handle("update", ({ params: { id }, payload: { title, text } }) =>
        Effect.gen(function*() {
          const rows = yield* sql<{ readonly id: string }>`update recipe set title = ${title}, text = ${checked(text)}
            where id = ${id} and deleted_at is null returning id`.pipe(Effect.orDie)
          if (rows.length === 0) return yield* Effect.fail(new RecipeNotFound())
        }))
      .handle("remove", ({ params: { id } }) =>
        Effect.gen(function*() {
          const { email } = yield* CurrentUser
          const rows = yield* sql<{ readonly id: string }>`update recipe
            set deleted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), deleted_by = ${email}
            where id = ${id} and deleted_at is null returning id`.pipe(Effect.orDie)
          if (rows.length === 0) return yield* Effect.fail(new RecipeNotFound())
        }))
  }))

export const DeletedLive = HttpApiBuilder.group(Api, "deleted", (handlers) =>
  Effect.gen(function*() {
    const sql = yield* SqlClient.SqlClient
    const photos = yield* Photos
    const deletedBy = sql.literal(nameOf("r.deleted_by"))
    const firstPhoto = sql.literal(FIRST_PHOTO)
    return handlers
      .handle("list", () =>
        sql<DeletedRecipe>`select r.id, r.title, r.deleted_at, ${deletedBy} as deleted_by, ${firstPhoto} as photo_id
          from recipe r left join member m on m.email = r.deleted_by
          where r.deleted_at is not null
          order by r.deleted_at desc`.pipe(
          Effect.map((rows) => rows.map((row) => new DeletedRecipe(row))),
          Effect.orDie
        ))
      .handle("restore", ({ params: { id } }) =>
        Effect.gen(function*() {
          const rows = yield* sql<{ readonly id: string }>`update recipe set deleted_at = null, deleted_by = null
            where id = ${id} and deleted_at is not null returning id`.pipe(Effect.orDie)
          if (rows.length === 0) return yield* Effect.fail(new RecipeNotFound())
        }))
      .handle("purge", ({ params: { id } }) =>
        Effect.gen(function*() {
          const keys = yield* sql<{ readonly r2Key: string }>`select p.r2_key from recipe_photo p
            join recipe r on r.id = p.recipe_id where r.id = ${id} and r.deleted_at is not null`.pipe(Effect.orDie)
          // Photo and favorite rows go with it (on delete cascade).
          const rows = yield* sql<{ readonly id: string }>`delete from recipe
            where id = ${id} and deleted_at is not null returning id`.pipe(Effect.orDie)
          if (rows.length === 0) return yield* Effect.fail(new RecipeNotFound())
          yield* photos.remove(keys.map((row) => row.r2Key))
        }))
  }))
