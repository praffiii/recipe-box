/** A list dot, step number or `→` at the start of a line. */
const MARKER = /^(?:[-•]\s+|\d+[.)]\s+|→\s*)/

/**
 * The bit of the recipe text around the first match of `query`, for search results (screen 8):
 * "…250 ml santan, 1 sdt pasta pandan…". Line breaks become ", ". Undefined when the text doesn't
 * contain the query (it matched the title only).
 */
export const snippet = (text: string, query: string, room = 30): string | undefined => {
  // Line by line, so the work stays linear in the text's length.
  const flat = text
    .split("\n")
    .map((line) => line.trim().replace(MARKER, ""))
    .filter((line) => line !== "")
    .join(", ")
  const at = flat.toLowerCase().indexOf(query.trim().toLowerCase())
  if (query.trim() === "" || at === -1) return undefined
  // Widen to whole words on both sides.
  let start = Math.max(0, at - room)
  let end = Math.min(flat.length, at + query.trim().length + room)
  while (start > 0 && /\S/.test(flat[start - 1] ?? "")) start--
  while (end < flat.length && /\S/.test(flat[end] ?? "")) end++
  return `${start > 0 ? "…" : ""}${flat.slice(start, end).trim()}${end < flat.length ? "…" : ""}`
}
