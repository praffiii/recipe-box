// The API contract, shared by the Worker (HttpApiBuilder) and the browser (HttpApiClient).
import { Schema } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"

/** The longest name the family sees; `member.name` has the same check. */
export const NAME_MAX_LENGTH = 30

/** A name as the family sees it: trimmed, 1 to 30 characters. */
export const Name = Schema.Trim.check(Schema.isNonEmpty(), Schema.isMaxLength(NAME_MAX_LENGTH))

/** The signed-in family member. `name` is null until they answer "Mau dipanggil apa?" (screen 0). */
export class Me extends Schema.Class<Me>("Me")({
  email: Schema.String,
  name: Schema.NullOr(Schema.String)
}) {}

export const MeGroup = HttpApiGroup.make("me")
  .add(HttpApiEndpoint.get("get", "/api/me", { success: Me }))
  // Sets the signed-in person's own name; the email always comes from the verified token.
  .add(HttpApiEndpoint.put("setName", "/api/me", { payload: Schema.Struct({ name: Name }), success: Me }))

/** Longest title and recipe text the form and the API accept. */
export const TITLE_MAX_LENGTH = 100
export const TEXT_MAX_LENGTH = 20_000

/** What the person types when adding or editing a recipe. Only the title is required. */
export const NewRecipe = Schema.Struct({
  title: Schema.Trim.check(Schema.isNonEmpty(), Schema.isMaxLength(TITLE_MAX_LENGTH)),
  text: Schema.Trim.check(Schema.isMaxLength(TEXT_MAX_LENGTH))
})

/**
 * A tile in the recipe grid. `author` is the name the family sees, or the email part before @.
 * `favorite` is the signed-in person's own star: favorites are per person.
 * `photoId` is the first photo, shown on the tile; without one the tile shows a monogram.
 * `snippet` is the recipe text around a search match (screen 8), null without a search or a text match.
 */
export class RecipeSummary extends Schema.Class<RecipeSummary>("RecipeSummary")({
  id: Schema.String,
  title: Schema.String,
  author: Schema.String,
  favorite: Schema.Boolean,
  photoId: Schema.NullOr(Schema.String),
  snippet: Schema.NullOr(Schema.String)
}) {}

/**
 * The recipe page. `text` is in the recipe text format (docs/specs, "Recipe text format").
 * `photoIds` are in the order they were added; each is served at `photoUrl(id)`.
 */
export class Recipe extends Schema.Class<Recipe>("Recipe")({
  id: Schema.String,
  title: Schema.String,
  text: Schema.String,
  author: Schema.String,
  createdAt: Schema.String,
  favorite: Schema.Boolean,
  photoIds: Schema.Array(Schema.String)
}) {}

/** Where the browser loads a photo from: only through the API, behind the family sign-in. */
export const photoUrl = (id: string) => `/api/photos/${id}`

/** The file isn't a JPEG, PNG or WebP photo, or is too big. */
export class PhotoRejected extends Schema.TaggedError<PhotoRejected>()("PhotoRejected", {}, { httpApiStatus: 400 }) {}

export class PhotoNotFound extends Schema.TaggedError<PhotoNotFound>()("PhotoNotFound", {}, { httpApiStatus: 404 }) {}

/** No recipe with this id, or it was deleted. */
export class RecipeNotFound extends Schema.TaggedError<RecipeNotFound>()("RecipeNotFound", {}, { httpApiStatus: 404 }) {}

export const RecipesGroup = HttpApiGroup.make("recipes")
  // Newest first; deleted recipes are left out. `q` keeps recipes whose title or text contains it.
  .add(
    HttpApiEndpoint.get("list", "/api/recipes", {
      query: { q: Schema.optionalKey(Schema.String) },
      success: Schema.Array(RecipeSummary)
    })
  )
  // "Resep hari ini": one recipe per day for the whole family, or null with no recipes yet.
  .add(HttpApiEndpoint.get("today", "/api/today", { success: Schema.NullOr(Recipe) }))
  // The author is always the signed-in person.
  .add(HttpApiEndpoint.post("create", "/api/recipes", { payload: NewRecipe, success: Schema.Struct({ id: Schema.String }) }))
  .add(
    HttpApiEndpoint.get("get", "/api/recipes/:id", { params: { id: Schema.String }, success: Recipe, error: RecipeNotFound })
  )
  // Adds one photo after the recipe's others. The body is the image file itself.
  .add(
    HttpApiEndpoint.post("addPhoto", "/api/recipes/:id/photos", {
      params: { id: Schema.String },
      payload: Schema.Uint8Array.pipe(HttpApiSchema.asUint8Array({ contentType: "image/jpeg" })),
      success: Schema.Struct({ id: Schema.String }),
      error: [RecipeNotFound, PhotoRejected]
    })
  )
  // Erases one photo of a recipe being edited, right away.
  .add(HttpApiEndpoint.delete("removePhoto", "/api/photos/:id", { params: { id: Schema.String }, error: PhotoNotFound }))
  // The image bytes, for <img src={photoUrl(id)}>. Photos of recipes in "Baru dihapus" stay viewable there.
  .add(
    HttpApiEndpoint.get("photo", "/api/photos/:id", {
      params: { id: Schema.String },
      success: Schema.Uint8Array.pipe(HttpApiSchema.asUint8Array()),
      error: PhotoNotFound
    })
  )
  // Stars or unstars the recipe for the signed-in person only.
  .add(
    HttpApiEndpoint.put("setFavorite", "/api/recipes/:id/favorite", {
      params: { id: Schema.String },
      payload: Schema.Struct({ favorite: Schema.Boolean }),
      error: RecipeNotFound
    })
  )
  // Moves the recipe to "Baru dihapus" (soft delete); it stays restorable there.
  .add(HttpApiEndpoint.delete("remove", "/api/recipes/:id", { params: { id: Schema.String }, error: RecipeNotFound }))
  // Anyone in the family can edit any recipe; the author stays who added it.
  .add(
    HttpApiEndpoint.put("update", "/api/recipes/:id", { params: { id: Schema.String }, payload: NewRecipe, error: RecipeNotFound })
  )

/** A recipe in "Baru dihapus". `deletedBy` is the name the family sees. */
export class DeletedRecipe extends Schema.Class<DeletedRecipe>("DeletedRecipe")({
  id: Schema.String,
  title: Schema.String,
  photoId: Schema.NullOr(Schema.String),
  deletedBy: Schema.String,
  deletedAt: Schema.String
}) {}

// "Baru dihapus" (screen 9). Recipes stay here until someone deletes them forever; there is no automatic purge.
export const DeletedGroup = HttpApiGroup.make("deleted")
  // Most recently deleted first.
  .add(HttpApiEndpoint.get("list", "/api/deleted", { success: Schema.Array(DeletedRecipe) }))
  .add(HttpApiEndpoint.post("restore", "/api/deleted/:id/restore", { params: { id: Schema.String }, error: RecipeNotFound }))
  // Erases the recipe and its photo files for good. Only a recipe already in "Baru dihapus" can be erased.
  .add(HttpApiEndpoint.delete("purge", "/api/deleted/:id", { params: { id: Schema.String }, error: RecipeNotFound }))

/** The model couldn't read the photo just now (busy, out of quota, or a broken reply). */
export class ReadFailed extends Schema.TaggedError<ReadFailed>()("ReadFailed", {}, { httpApiStatus: 502 }) {}

/** One shrunk photo as a `data:` URL, the form Workers AI takes images in. */
export const PhotoDataUrl = Schema.String.check(
  Schema.isPattern(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
  Schema.isMaxLength(7_500_000)
)

// "Dari foto": one photo per request, so the phone can show progress per photo. Nothing is stored:
// the photos go to R2 only when the person saves the checked recipe.
export const ReadGroup = HttpApiGroup.make("read").add(
  HttpApiEndpoint.post("photo", "/api/read", {
    payload: Schema.Struct({ photo: PhotoDataUrl }),
    // In the recipe text format; unsure words are marked `[?word]`. Empty strings: nothing readable.
    success: Schema.Struct({ title: Schema.String, text: Schema.String }),
    error: ReadFailed
  })
)

export const Api = HttpApi.make("recipe-box").add(MeGroup).add(RecipesGroup).add(DeletedGroup).add(ReadGroup)
