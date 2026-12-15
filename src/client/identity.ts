import { Option, Schema } from "effect"
import { NAME_MAX_LENGTH } from "../shared/api.ts"

/** The first word of a full name, cut to the name limit: "Siti Rahma" → "Siti". */
export const firstName = (fullName: string): string | undefined =>
  fullName.trim().split(/\s+/)[0]?.slice(0, NAME_MAX_LENGTH) || undefined

// Cloudflare's docs don't list `name` for this endpoint, so it is optional; Google sign-ins carry it.
const Identity = Schema.Struct({ name: Schema.optional(Schema.String) })

/**
 * The Google first name, read from Cloudflare Access's identity endpoint on our own origin.
 * Undefined when there is none: no Access in local dev, a failed request, or no name in the reply.
 */
export const googleFirstName = async (): Promise<string | undefined> => {
  try {
    const res = await fetch("/cdn-cgi/access/get-identity")
    if (!res.ok || !res.headers.get("content-type")?.includes("json")) return undefined
    const identity = Schema.decodeUnknownOption(Identity)(await res.json())
    return Option.isSome(identity) && identity.value.name !== undefined ? firstName(identity.value.name) : undefined
  } catch {
    return undefined
  }
}
