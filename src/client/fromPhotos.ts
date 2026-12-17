// "Dari foto": each photo is read on its own, in the order the person put them in, then joined.

export interface Reading {
  readonly title: string
  readonly text: string
}

/** The pages joined in order: the first title found, and every page's text with a blank line between. */
export const joinReadings = (readings: ReadonlyArray<Reading>): Reading => ({
  title: readings.map((reading) => reading.title.trim()).find((title) => title !== "") ?? "",
  text: readings
    .flatMap((reading) => {
      const text = reading.text.trim()
      return text === "" ? [] : [text]
    })
    .join("\n\n")
})

/** `items` with the one at `from` moved to `to`, for reordering pages by dragging. */
export const move = <A>(items: ReadonlyArray<A>, from: number, to: number): ReadonlyArray<A> => {
  const moved = items[from]
  if (moved === undefined || from === to) return items
  const rest = items.filter((_, i) => i !== from)
  return [...rest.slice(0, to), moved, ...rest.slice(to)]
}

/** A shrunk photo as a `data:` URL, the form the read endpoint takes. */
export const toDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener("load", () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Unreadable photo"))))
    reader.addEventListener("error", () => reject(reader.error ?? new Error("Unreadable photo")))
    reader.readAsDataURL(blob)
  })

/**
 * Hands the photos picked in "Tambah resep" to the Foto resep screen. Files can't travel in a URL,
 * and the picker must open from the tap itself, so they wait here for one screen to take them.
 */
let picked: ReadonlyArray<File> = []
export const handOver = (files: ReadonlyArray<File>) => {
  picked = files
}
export const takePicked = (): ReadonlyArray<File> => {
  const files = picked
  picked = []
  return files
}
