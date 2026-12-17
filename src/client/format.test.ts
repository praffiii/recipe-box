import { describe, expect, it } from "vitest"
import { formatDay, monogram, splitMatches, timeAgo, whatsappLink } from "./format.ts"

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

describe("splitMatches", () => {
  it("marks every match, ignoring case", () => {
    expect(splitMatches("…250 ml Santan, santan kental", "santan")).toEqual([
      { text: "…250 ml ", match: false },
      { text: "Santan", match: true },
      { text: ", ", match: false },
      { text: "santan", match: true },
      { text: " kental", match: false }
    ])
  })

  it("leaves the text whole without a search", () => {
    expect(splitMatches("Sop Buntut", " ")).toEqual([{ text: "Sop Buntut", match: false }])
  })
})

describe("timeAgo", () => {
  const now = Date.parse("2026-12-17T12:00:00Z")
  it.each([
    ["2026-12-17T11:59:40Z", "baru saja"],
    ["2026-12-17T11:55:00Z", "5 menit lalu"],
    ["2026-12-17T09:00:00Z", "3 jam lalu"],
    ["2026-12-16T10:00:00Z", "kemarin"],
    ["2026-12-15T11:00:00Z", "2 hari lalu"]
  ])("%s is %s", (iso, text) => {
    expect(timeAgo(iso, now)).toBe(text)
  })
})
