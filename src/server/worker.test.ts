import { env, exports } from "cloudflare:workers"
import { describe, expect, it } from "vitest"
import { DEV_EMAIL } from "./access.ts"

const api = (path: string) => exports.default.fetch(`https://example.com${path}`)

describe("api", () => {
  it("returns JSON 404 for an unknown API route", async () => {
    const res = await api("/api/does-not-exist")
    expect(res.status).toBe(404)
    expect(res.headers.get("content-type")).toContain("application/json")
  })

  it("returns the signed-in email, with no name before they pick one", async () => {
    await env.DB.prepare("delete from member").run()
    const res = await api("/api/me")
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ email: DEV_EMAIL, name: null })
  })

  it("returns the name from member once it is saved", async () => {
    await env.DB.prepare("insert or replace into member (email, name) values (?, ?)").bind(DEV_EMAIL, "Mama").run()
    expect(await (await api("/api/me")).json()).toEqual({ email: DEV_EMAIL, name: "Mama" })
  })
})
