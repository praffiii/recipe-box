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

/** How long ago, the way Baru dihapus says it: "baru saja", "5 menit lalu", "3 jam lalu", "kemarin", "2 hari lalu". */
export const timeAgo = (iso: string, now: number): string => {
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000)
  if (minutes < 1) return "baru saja"
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  return days === 1 ? "kemarin" : `${days} hari lalu`
}
