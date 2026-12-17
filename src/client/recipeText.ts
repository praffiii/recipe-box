// Reads the recipe text format (docs/specs, "Recipe text format"). The recipe page and,
// later, Mode masak and the edit box all read text through this, so they agree.

/** One line of a block. Anything that isn't a heading, list line or step is `plain`, as written. */
export type Line =
  | { readonly kind: "heading"; readonly text: string }
  | { readonly kind: "item"; readonly text: string }
  | { readonly kind: "step"; readonly number: string; readonly text: string }
  | { readonly kind: "plain"; readonly text: string }

/** A `→ action` line with the lines it applies to: those since the block start, a heading or the previous action. */
export interface Bracket {
  readonly kind: "bracket"
  readonly lines: ReadonlyArray<Line>
  readonly action: string
}

/** A run of lines between blank lines. In Mode masak, each block is one screen. */
export type Block = ReadonlyArray<Line | Bracket>

const ITEM = /^\s*[-•]\s+(.*)$/
const STEP = /^\s*(\d+[.)])\s+(.*)$/
const ACTION = /^\s*→\s*(.*)$/

const readLine = (line: string): Line => {
  const item = ITEM.exec(line)
  if (item) return { kind: "item", text: item[1] ?? "" }
  const step = STEP.exec(line)
  if (step) return { kind: "step", number: step[1] ?? "", text: step[2] ?? "" }
  const trimmed = line.trim()
  if (trimmed.length > 1 && trimmed.endsWith(":")) return { kind: "heading", text: trimmed.slice(0, -1).trimEnd() }
  return { kind: "plain", text: line }
}

const readBlock = (lines: ReadonlyArray<string>): Block => {
  const parts: Array<Line | Bracket> = []
  let run: Array<Line> = []
  for (const raw of lines) {
    const action = ACTION.exec(raw)
    if (action) {
      parts.push({ kind: "bracket", lines: run, action: action[1] ?? "" })
      run = []
      continue
    }
    const line = readLine(raw)
    if (line.kind === "heading") {
      parts.push(...run, line)
      run = []
    } else {
      run.push(line)
    }
  }
  return [...parts, ...run]
}

export const parseRecipeText = (text: string): ReadonlyArray<Block> => {
  const blocks: Array<Array<string>> = []
  let current: Array<string> = []
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === "") {
      if (current.length > 0) blocks.push(current)
      current = []
    } else {
      current.push(line)
    }
  }
  if (current.length > 0) blocks.push(current)
  return blocks.map(readBlock)
}

/** A piece of a line: `*bold*` is bold, and `[?word]` (a word the AI was unsure about) shows as the plain word. */
export interface Span {
  readonly text: string
  readonly bold: boolean
}

const INLINE = /\*([^*\n]+)\*|\[\?([^\]\n]+)\]/g

export const parseInline = (text: string): ReadonlyArray<Span> => {
  const spans: Array<Span> = []
  let last = 0
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) spans.push({ text: text.slice(last, match.index), bold: false })
    const bold = match[1]
    spans.push(bold === undefined ? { text: match[2] ?? "", bold: false } : { text: bold, bold: true })
    last = match.index + match[0].length
  }
  if (last < text.length) spans.push({ text: text.slice(last), bold: false })
  return spans
}

/** How the edit box colours a piece of text. Only colours: every piece keeps the textarea's font, so the caret lines up. */
export type Tone = "plain" | "heading" | "action" | "marker" | "unsure" | "unsure-bracket"

export interface Piece {
  readonly text: string
  readonly tone: Tone
}

const UNSURE = /\[\?([^\]\n]+)\]/g

/** One line of the edit box, cut into coloured pieces (docs/specs, "Edit box colouring"). */
export const colourLine = (line: string): ReadonlyArray<Piece> => {
  if (ACTION.test(line)) return [{ text: line, tone: "action" }]
  const lineTone: Tone = readLine(line).kind === "heading" ? "heading" : "plain"
  const pieces: Array<Piece> = []
  let rest = line
  // The list dash or step number is dimmed, the rest keeps the line's colour.
  const marker = /^\s*(?:[-•]|\d+[.)])\s+/.exec(rest)
  if (marker !== null) {
    pieces.push({ text: marker[0], tone: "marker" })
    rest = rest.slice(marker[0].length)
  }
  let last = 0
  for (const match of rest.matchAll(UNSURE)) {
    if (match.index > last) pieces.push({ text: rest.slice(last, match.index), tone: lineTone })
    pieces.push({ text: "[?", tone: "unsure-bracket" }, { text: match[1] ?? "", tone: "unsure" }, { text: "]", tone: "unsure-bracket" })
    last = match.index + match[0].length
  }
  if (last < rest.length) pieces.push({ text: rest.slice(last), tone: lineTone })
  return pieces
}
