// The API contract, shared by the Worker (HttpApiBuilder) and the browser (HttpApiClient).
import { Schema } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api"

/** The signed-in family member. `name` is null until they answer "Mau dipanggil apa?" (screen 0). */
export class Me extends Schema.Class<Me>("Me")({
  email: Schema.String,
  name: Schema.NullOr(Schema.String)
}) {}

export const MeGroup = HttpApiGroup.make("me").add(HttpApiEndpoint.get("get", "/api/me", { success: Me }))

export const Api = HttpApi.make("recipe-box").add(MeGroup)
