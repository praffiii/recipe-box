/** Up to two letters for a recipe without a photo: "Kue Bawang" → "KB". */
export const monogram = (title: string): string =>
  title
    .split(/\s+/)
    .filter((word) => word !== "")
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("")

/** "12 Desember", with the year only when it isn't this year: "3 Maret 2025". */
export const formatDay = (iso: string, thisYear: number): string => {
  const date = new Date(iso)
  const options: Intl.DateTimeFormatOptions =
    date.getFullYear() === thisYear ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" }
  return date.toLocaleDateString("id-ID", options)
}

/** Opens WhatsApp with the recipe as a plain message; the person picks who to send it to. Text only: a link would hit the family sign-in. */
export const whatsappLink = (recipe: { readonly title: string; readonly text: string }): string => {
  const message = recipe.text === "" ? `*${recipe.title}*` : `*${recipe.title}*\n\n${recipe.text}`
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}

/** `text` cut into pieces, marking each case-insensitive match of `query`, for highlighting search words. */
export const splitMatches = (text: string, query: string): ReadonlyArray<{ readonly text: string; readonly match: boolean }> => {
  const needle = query.trim().toLowerCase()
  if (needle === "") return [{ text, match: false }]
  const pieces: Array<{ text: string; match: boolean }> = []
  const haystack = text.toLowerCase()
  let from = 0
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, from)) {
    if (at > from) pieces.push({ text: text.slice(from, at), match: false })
    pieces.push({ text: text.slice(at, at + needle.length), match: true })
    from = at + needle.length
  }
  if (from < text.length) pieces.push({ text: text.slice(from), match: false })
  return pieces
}
