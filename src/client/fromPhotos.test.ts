import { describe, expect, it } from "vitest"
import { joinReadings, move } from "./fromPhotos.ts"

describe("joinReadings", () => {
  it("keeps the first title and joins every page's text in order", () => {
    expect(
      joinReadings([
        { title: " Lumpur Surga ", text: "Bahan lapisan hijau:\n- 3 butir telur\n" },
        { title: "", text: "  " },
        { title: "Halaman 2", text: "Bahan lapisan putih:\n- 2 sdm gula pasir" }
      ])
    ).toEqual({ title: "Lumpur Surga", text: "Bahan lapisan hijau:\n- 3 butir telur\n\nBahan lapisan putih:\n- 2 sdm gula pasir" })
  })

  it("is empty when nothing was readable", () => {
    expect(joinReadings([{ title: "", text: "" }])).toEqual({ title: "", text: "" })
  })
})

describe("move", () => {
  it("moves a page forward or back", () => {
    expect(move(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"])
    expect(move(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"])
    expect(move(["a", "b", "c"], 1, 1)).toEqual(["a", "b", "c"])
  })
})
