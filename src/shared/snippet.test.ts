import { describe, expect, it } from "vitest"
import { snippet } from "./snippet.ts"

describe("snippet", () => {
  const text = "Bahan lapisan hijau:\n- 3 butir telur\n- 100 gr gula pasir\n→ aduk\n- 250 ml santan\n- 1 sdt pasta pandan\n- 20 gr tepung terigu / 2 sdm"

  it("shows whole words around the first match, joining lines with commas", () => {
    expect(snippet(text, "santan", 12)).toBe("…aduk, 250 ml santan, 1 sdt pasta…")
  })

  it("ignores case and the search's surrounding spaces", () => {
    expect(snippet(text, "  SANTAN ", 12)).toBe("…aduk, 250 ml santan, 1 sdt pasta…")
  })

  it("has no ellipsis at the very start or end", () => {
    expect(snippet("santan kental", "santan")).toBe("santan kental")
    expect(snippet("- 1 bungkus santan", "santan")).toBe("1 bungkus santan")
  })

  it("stays quick on text full of blank space", () => {
    const started = performance.now()
    expect(snippet(`${" \n".repeat(10_000)}x`, "santan")).toBeUndefined()
    expect(performance.now() - started).toBeLessThan(50)
  })

  it("is undefined when only the title matched", () => {
    expect(snippet(text, "rendang")).toBeUndefined()
    expect(snippet(text, " ")).toBeUndefined()
  })
})
