import { env, exports } from "cloudflare:workers"
import { beforeEach, describe, expect, it } from "vitest"
import { DEV_EMAIL } from "./access.ts"

const api = (path: string, init?: RequestInit) => exports.default.fetch(`https://example.com${path}`, init)

const setName = (body: { readonly name: string; readonly email?: string }) =>
  api("/api/me", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })

const members = async () =>
  (await env.DB.prepare("select email, name from member order by email").all()).results

describe("api", () => {
  beforeEach(async () => {
    await env.DB.prepare("delete from member").run()
  })

  it("returns JSON 404 for an unknown API route", async () => {
    const res = await api("/api/does-not-exist")
    expect(res.status).toBe(404)
    expect(res.headers.get("content-type")).toContain("application/json")
  })

  it("returns the signed-in email, with no name before they pick one", async () => {
    const res = await api("/api/me")
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ email: DEV_EMAIL, name: null })
  })

  it("saves a trimmed name, and saving again replaces it", async () => {
    const first = await setName({ name: "  Mama Siti  " })
    expect(first.status).toBe(200)
    expect(await first.json()).toEqual({ email: DEV_EMAIL, name: "Mama Siti" })

    expect((await setName({ name: "Oma" })).status).toBe(200)
    expect(await (await api("/api/me")).json()).toEqual({ email: DEV_EMAIL, name: "Oma" })
    expect(await members()).toEqual([{ email: DEV_EMAIL, name: "Oma" }])
  })

  it("only ever writes the signed-in person's own name", async () => {
    expect((await setName({ name: "Papa", email: "someone-else@example.com" })).status).toBe(200)
    expect(await members()).toEqual([{ email: DEV_EMAIL, name: "Papa" }])
  })

  it.each([
    ["empty", ""],
    ["only spaces", "   "],
    ["longer than 30 characters", "x".repeat(31)]
  ])("rejects a name that is %s", async (_, name) => {
    expect((await setName({ name })).status).toBe(400)
    expect(await members()).toEqual([])
  })

  it("accepts a name of exactly 30 characters", async () => {
    expect((await setName({ name: "x".repeat(30) })).status).toBe(200)
  })
})
