import { describe, expect, it } from "vitest"
import { firstName } from "./identity.ts"

describe("firstName", () => {
  it("takes the first word of the Google name", () => {
    expect(firstName("Siti Rahma")).toBe("Siti")
    expect(firstName("  Budi  ")).toBe("Budi")
  })

  it("has no answer for a blank name, and stays within the name limit", () => {
    expect(firstName("   ")).toBeUndefined()
    expect(firstName("x".repeat(40))).toBe("x".repeat(30))
  })
})
