// The signed-in family member, handed to the Effect handlers per request after the Access check.
import { Context } from "effect"

export class CurrentUser extends Context.Service<CurrentUser, { readonly email: string }>()("app/CurrentUser") {}
