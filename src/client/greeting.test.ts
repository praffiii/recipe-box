import { describe, expect, it } from "vitest"
import { displayName, greeting } from "./greeting.ts"

describe("greeting", () => {
  it("follows the Indonesian parts of the day", () => {
    expect([3, 4, 10, 11, 14, 15, 17, 18, 23].map(greeting)).toEqual([
      "Selamat malam",
      "Selamat pagi",
      "Selamat pagi",
      "Selamat siang",
      "Selamat siang",
      "Selamat sore",
      "Selamat sore",
      "Selamat malam",
      "Selamat malam"
    ])
  })
})

describe("displayName", () => {
  it("uses the picked name, else the part of the email before @", () => {
    expect(displayName({ email: "siti@example.com", name: "Mama" })).toBe("Mama")
    expect(displayName({ email: "siti@example.com", name: null })).toBe("siti")
  })
})
