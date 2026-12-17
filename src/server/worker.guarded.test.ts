import { exports } from "cloudflare:workers"
import { describe, expect, it } from "vitest"

// This project runs without ACCESS_DEV_BYPASS and with empty Access vars,
// exactly like a fresh production deploy before Access is configured.
describe("Worker without Access configured", () => {
  it("rejects API requests with 401 JSON", async () => {
    const res = await exports.default.fetch("https://example.com/api/me")
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: "Unauthorized" })
  })

  it("refuses a photo even with its exact URL", async () => {
    const res = await exports.default.fetch(`https://example.com/api/photos/${crypto.randomUUID()}`)
    expect(res.status).toBe(401)
  })

  it("rejects a forged Access header", async () => {
    const res = await exports.default.fetch("https://example.com/api/me", { headers: { "Cf-Access-Jwt-Assertion": "forged" } })
    expect(res.status).toBe(401)
  })
})
