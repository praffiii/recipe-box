import { createRemoteJWKSet, jwtVerify } from "jose"
import type { JWTVerifyGetKey } from "jose"

export interface AccessConfig {
  readonly teamDomain: string
  readonly audience: string
  readonly devBypass: boolean
}

/** The Worker vars Access needs. `ACCESS_DEV_BYPASS` is set only under `alchemy dev` (src/infra/workerEnv.ts) and in the Vitest Worker project. */
export interface AccessEnv {
  readonly ACCESS_TEAM_DOMAIN: string
  readonly ACCESS_AUD: string
  readonly ACCESS_DEV_BYPASS?: string
}

/** Who is signed in when the dev bypass is on. */
export const DEV_EMAIL = "dev@localhost"

// Accept the team domain as it is often copied, `https://<team>.cloudflareaccess.com/`.
const toHost = (teamDomain: string) => teamDomain.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "")

export const readAccessConfig = (env: AccessEnv): AccessConfig => ({
  teamDomain: toHost(env.ACCESS_TEAM_DOMAIN),
  audience: env.ACCESS_AUD,
  devBypass: env.ACCESS_DEV_BYPASS === "true"
})

// One remote key set per team domain, reused across requests (jose caches the keys).
const remoteKeys = new Map<string, JWTVerifyGetKey>()
const keysFor = (teamDomain: string): JWTVerifyGetKey => {
  let keys = remoteKeys.get(teamDomain)
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`))
    remoteKeys.set(teamDomain, keys)
  }
  return keys
}

/**
 * The signed-in family member's email, from a valid Cloudflare Access JWT.
 * Fails closed: missing config, a missing header, a token without an email,
 * or any verification error is `undefined`.
 */
export const verifyAccess = async (
  request: Request,
  config: AccessConfig,
  keys?: JWTVerifyGetKey
): Promise<string | undefined> => {
  if (config.devBypass) return DEV_EMAIL
  if (!config.teamDomain || !config.audience) return undefined
  const token = request.headers.get("Cf-Access-Jwt-Assertion")
  if (!token) return undefined
  try {
    const { payload } = await jwtVerify(token, keys ?? keysFor(config.teamDomain), {
      issuer: `https://${config.teamDomain}`,
      audience: config.audience
    })
    return typeof payload["email"] === "string" && payload["email"] !== "" ? payload["email"] : undefined
  } catch {
    return undefined
  }
}
