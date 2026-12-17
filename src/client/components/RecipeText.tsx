import { ArrowBendDownRightIcon } from "@phosphor-icons/react"
import { parseInline, parseRecipeText } from "../recipeText.ts"
import type { Bracket, Line } from "../recipeText.ts"

/**
 * The recipe text on the recipe page, read with the recipe text format: big text for reading
 * while cooking, headings bold, a violet bracket for lines that share a `→` action.
 * Nothing is counted, ticked or guessed; text that ignores the format shows as typed.
 */
export function RecipeText({ text }: { readonly text: string }) {
  return (
    <div className="flex flex-col gap-7 text-[21px] leading-8 text-text-body">
      {parseRecipeText(text).map((block, b) => (
        <div key={b} className="flex flex-col gap-1.5">
          {block.map((part, p) =>
            part.kind === "bracket" ? <BracketGroup key={p} bracket={part} /> : <LineView key={p} line={part} first={p === 0} />
          )}
        </div>
      ))}
    </div>
  )
}

/** A line's text with `*bold*` shown bold and `[?word]` markers dropped. */
export function Inline({ text }: { readonly text: string }) {
  return parseInline(text).map((span, i) =>
    span.bold ? (
      <strong key={i} className="font-bold text-text-primary">
        {span.text}
      </strong>
    ) : (
      span.text
    )
  )
}

function LineView({ line, first }: { readonly line: Line; readonly first: boolean }) {
  switch (line.kind) {
    case "heading":
      return (
        <h2 className={`mb-1.5 text-[23px] leading-7.5 font-bold tracking-[-0.015em] text-text-primary ${first ? "" : "mt-6"}`}>
          <Inline text={line.text} />
        </h2>
      )
    case "item":
      return (
        <p className="flex gap-3">
          <span aria-hidden className="flex h-8 w-1.75 shrink-0 items-center">
            <span className="size-1.5 rounded-full bg-text-dim" />
          </span>
          <span className="min-w-0 flex-1">
            <Inline text={line.text} />
          </span>
        </p>
      )
    case "step":
      return (
        <p className="flex gap-3">
          <span className="shrink-0 font-semibold text-accent-text tabular-nums">{line.number}</span>
          <span className="min-w-0 flex-1">
            <Inline text={line.text} />
          </span>
        </p>
      )
    case "plain":
      return (
        <p className="whitespace-pre-wrap">
          <Inline text={line.text} />
        </p>
      )
  }
}

// Like the bracket in the handwriting: a violet line beside the lines, the action under them.
function BracketGroup({ bracket }: { readonly bracket: Bracket }) {
  return (
    <div className="my-1.5 flex flex-col gap-1.5 border-l-3 border-accent-glow/55 bg-linear-to-r from-accent-glow/12 to-transparent to-60% pt-1.5 pb-2 pl-4">
      {bracket.lines.map((line, i) => (
        <LineView key={i} line={line} first={i === 0} />
      ))}
      <p className="flex items-center gap-2 pt-1 leading-7 font-bold text-accent-text">
        <ArrowBendDownRightIcon size={22} weight="bold" className="shrink-0" />
        <Inline text={bracket.action} />
      </p>
    </div>
  )
}
