import { describe, expect, it } from "vitest"
import { colourLine, parseInline, parseRecipeText } from "./recipeText.ts"

describe("parseRecipeText", () => {
  it("reads Lumpur Surga: headings, a bracketed action, list lines, and blocks", () => {
    const text = [
      "Bahan lapisan hijau:",
      "- 3 butir telur",
      "- 100 gr gula pasir",
      "→ aduk",
      "- 250 ml santan",
      "• 20 gr tepung terigu / 2 sdm",
      "",
      "Bahan lapisan putih:",
      "- sejumput garam"
    ].join("\n")

    expect(parseRecipeText(text)).toEqual([
      [
        { kind: "heading", text: "Bahan lapisan hijau" },
        {
          kind: "bracket",
          lines: [
            { kind: "item", text: "3 butir telur" },
            { kind: "item", text: "100 gr gula pasir" }
          ],
          action: "aduk"
        },
        { kind: "item", text: "250 ml santan" },
        { kind: "item", text: "20 gr tepung terigu / 2 sdm" }
      ],
      [
        { kind: "heading", text: "Bahan lapisan putih" },
        { kind: "item", text: "sejumput garam" }
      ]
    ])
  })

  it("reads numbered steps written either way", () => {
    expect(parseRecipeText("1. Tumis bumbu\n2) Masukkan daging")).toEqual([
      [
        { kind: "step", number: "1.", text: "Tumis bumbu" },
        { kind: "step", number: "2)", text: "Masukkan daging" }
      ]
    ])
  })

  it("brackets only the lines after the previous heading", () => {
    const [block] = parseRecipeText("Saus:\n- kecap\n→ campur")
    expect(block).toEqual([
      { kind: "heading", text: "Saus" },
      { kind: "bracket", lines: [{ kind: "item", text: "kecap" }], action: "campur" }
    ])
  })

  it("shows text that ignores the format exactly as typed", () => {
    const text = "Rebus air sampai mendidih, lalu masukkan mie.\n  Tunggu 3 menit (jangan terlalu lama)"
    expect(parseRecipeText(text)).toEqual([
      [
        { kind: "plain", text: "Rebus air sampai mendidih, lalu masukkan mie." },
        { kind: "plain", text: "  Tunggu 3 menit (jangan terlalu lama)" }
      ]
    ])
  })

  it("treats several blank lines as one break and ignores empty text", () => {
    expect(parseRecipeText("a\n\n\n\nb")).toHaveLength(2)
    expect(parseRecipeText("  \n\n")).toEqual([])
  })
})

describe("parseInline", () => {
  it("bolds *words* and drops the unsure marker but keeps the word", () => {
    expect(parseInline("*Jangan* diaduk [?terlalu] lama")).toEqual([
      { text: "Jangan", bold: true },
      { text: " diaduk ", bold: false },
      { text: "terlalu", bold: false },
      { text: " lama", bold: false }
    ])
  })

  it("leaves amounts and lone asterisks alone", () => {
    expect(parseInline("20 gr / 2 sdm * secukupnya")).toEqual([{ text: "20 gr / 2 sdm * secukupnya", bold: false }])
  })
})

describe("colourLine", () => {
  it("colours headings and → actions as whole lines", () => {
    expect(colourLine("Bahan lapisan hijau:")).toEqual([{ text: "Bahan lapisan hijau:", tone: "heading" }])
    expect(colourLine("→ aduk rata")).toEqual([{ text: "→ aduk rata", tone: "action" }])
  })

  it("dims the list dash or step number", () => {
    expect(colourLine("- 3 butir telur")).toEqual([
      { text: "- ", tone: "marker" },
      { text: "3 butir telur", tone: "plain" }
    ])
    expect(colourLine("2. Kukus")).toEqual([
      { text: "2. ", tone: "marker" },
      { text: "Kukus", tone: "plain" }
    ])
  })

  it("marks unsure words, keeping every character so the caret lines up", () => {
    const pieces = colourLine("- 1 sdt pasta [?pandan] hijau")
    expect(pieces.map((piece) => piece.text).join("")).toBe("- 1 sdt pasta [?pandan] hijau")
    expect(pieces).toContainEqual({ text: "pandan", tone: "unsure" })
  })
})
