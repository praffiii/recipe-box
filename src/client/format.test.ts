import { describe, expect, it } from "vitest"
import { formatDay, monogram, whatsappLink } from "./format.ts"

describe("monogram", () => {
  it.each([
    ["Kue Bawang", "KB"],
    ["rendang", "R"],
    ["  Sop  Buntut Sapi ", "SB"]
  ])("%s → %s", (title, expected) => expect(monogram(title)).toBe(expected))
})

describe("formatDay", () => {
  it("leaves the year out for this year", () => {
    expect(formatDay(new Date(2026, 11, 12, 10).toISOString(), 2026)).toBe("12 Desember")
  })

  it("adds the year for an earlier year", () => {
    expect(formatDay(new Date(2025, 2, 3, 10).toISOString(), 2026)).toBe("3 Maret 2025")
  })
})

describe("whatsappLink", () => {
  it("sends the bold title, a blank line, then the text with line breaks and Indonesian characters intact", () => {
    const link = whatsappLink({ title: "Lumpur Surga", text: "- 3 butir telur\n→ aduk" })
    expect(link.startsWith("https://wa.me/?text=")).toBe(true)
    expect(decodeURIComponent(link.slice("https://wa.me/?text=".length))).toBe("*Lumpur Surga*\n\n- 3 butir telur\n→ aduk")
  })

  it("sends only the title when there is no text", () => {
    expect(decodeURIComponent(whatsappLink({ title: "Rendang", text: "" }).split("text=")[1] ?? "")).toBe("*Rendang*")
  })
})
