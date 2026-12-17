import { describe, expect, it } from "vitest"
import { workerEnv } from "./workerEnv.ts"

describe("workerEnv", () => {
  it("adds the Access bypass only under alchemy dev", () => {
    expect(workerEnv({ dev: true, db: "db", photos: "bucket" })).toEqual({
      DB: "db",
      PHOTOS: "bucket",
      ACCESS_TEAM_DOMAIN: "praffi.cloudflareaccess.com",
      ACCESS_AUD: "dev",
      ACCESS_DEV_BYPASS: "true",
      AI_FAKE: "true"
    })
  })

  it("never carries the bypass on a deployed Worker", () => {
    const env = workerEnv({ dev: false, db: "db", photos: "bucket", aud: "aud-1", ai: "ai" })
    expect(env).toEqual({ DB: "db", PHOTOS: "bucket", ACCESS_TEAM_DOMAIN: "praffi.cloudflareaccess.com", ACCESS_AUD: "aud-1", AI: "ai" })
    expect("ACCESS_DEV_BYPASS" in env).toBe(false)
    expect("AI_FAKE" in env).toBe(false)
  })
})
