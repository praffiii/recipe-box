// The API contract, shared by the Worker (HttpApiBuilder) and the browser (HttpApiClient).
import { Schema } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api"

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

export const Api = HttpApi.make("recipe-box").add(MeGroup)
