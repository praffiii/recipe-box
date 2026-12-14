import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose"
import type { JWTPayload, JWTVerifyGetKey } from "jose"
import { beforeAll, describe, expect, it } from "vitest"
import { DEV_EMAIL, readAccessConfig, verifyAccess } from "./access.ts"
import type { AccessConfig } from "./access.ts"

const teamDomain = "praffi.cloudflareaccess.com"
const audience = "test-aud"
const config: AccessConfig = { teamDomain, audience, devBypass: false }

type KeyPair = Awaited<ReturnType<typeof generateKeyPair>>
let trusted: KeyPair
let other: KeyPair
let keys: JWTVerifyGetKey

beforeAll(async () => {
  trusted = await generateKeyPair("RS256")
  other = await generateKeyPair("RS256")
  const jwk = await exportJWK(trusted.publicKey)
  keys = createLocalJWKSet({ keys: [{ ...jwk, kid: "trusted", alg: "RS256" }] })
})

const sign = (opts: { key?: KeyPair; aud?: string; exp?: string | number; claims?: JWTPayload } = {}) =>
  new SignJWT(opts.claims ?? { email: "mama@example.com" })
    .setProtectedHeader({ alg: "RS256", kid: "trusted" })
    .setIssuer(`https://${teamDomain}`)
    .setAudience(opts.aud ?? audience)
    .setIssuedAt()
    .setExpirationTime(opts.exp ?? "1h")
    .sign((opts.key ?? trusted).privateKey)

const request = (token?: string) =>
  new Request("https://example.com/api/me", token ? { headers: { "Cf-Access-Jwt-Assertion": token } } : {})

// A key lookup that records whether verification was even attempted.
const spyKeys = () => {
  const calls = { count: 0 }
  const get: JWTVerifyGetKey = (header, token) => {
    calls.count++
    return keys(header, token)
  }
  return { calls, get }
}

describe("verifyAccess", () => {
  it("returns the email from a valid token", async () => {
    expect(await verifyAccess(request(await sign()), config, keys)).toBe("mama@example.com")
  })
  it("rejects a missing header", async () => {
    expect(await verifyAccess(request(), config, keys)).toBeUndefined()
  })
  it("rejects a wrong audience", async () => {
    expect(await verifyAccess(request(await sign({ aud: "someone-else" })), config, keys)).toBeUndefined()
  })
  it("rejects an expired token", async () => {
    expect(await verifyAccess(request(await sign({ exp: Math.floor(Date.now() / 1000) - 60 })), config, keys)).toBeUndefined()
  })
  it("rejects a token signed by another key", async () => {
    expect(await verifyAccess(request(await sign({ key: other })), config, keys)).toBeUndefined()
  })
  it("rejects a malformed token", async () => {
    expect(await verifyAccess(request("forged"), config, keys)).toBeUndefined()
  })
  it("rejects a valid token without an email (a service token)", async () => {
    expect(await verifyAccess(request(await sign({ claims: { common_name: "bot.access" } })), config, keys)).toBeUndefined()
  })
  it("fails closed when audience or team domain is empty, without attempting verification", async () => {
    const spy = spyKeys()
    const token = await sign()
    expect(await verifyAccess(request(token), { ...config, audience: "" }, spy.get)).toBeUndefined()
    expect(await verifyAccess(request(token), { ...config, teamDomain: "" }, spy.get)).toBeUndefined()
    expect(spy.calls.count).toBe(0)
  })
  it("signs in as the dev user when the dev bypass is on", async () => {
    expect(await verifyAccess(request(), { teamDomain: "", audience: "", devBypass: true }, keys)).toBe(DEV_EMAIL)
  })
})

describe("readAccessConfig", () => {
  const base = { ACCESS_TEAM_DOMAIN: teamDomain, ACCESS_AUD: audience }
  it("accepts a team domain pasted as a URL", () => {
    expect(readAccessConfig({ ...base, ACCESS_TEAM_DOMAIN: "https://praffi.cloudflareaccess.com/" }).teamDomain).toBe(teamDomain)
  })
  it("turns the bypass on only for exactly \"true\"", () => {
    expect(readAccessConfig({ ...base, ACCESS_DEV_BYPASS: "true" }).devBypass).toBe(true)
    expect(readAccessConfig({ ...base, ACCESS_DEV_BYPASS: "1" }).devBypass).toBe(false)
    expect(readAccessConfig({ ...base, ACCESS_DEV_BYPASS: "TRUE" }).devBypass).toBe(false)
    expect(readAccessConfig(base).devBypass).toBe(false)
  })
})
