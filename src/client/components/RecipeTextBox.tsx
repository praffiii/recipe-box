import type { ComponentProps } from "react"
import { colourLine } from "../recipeText.ts"
import type { Tone } from "../recipeText.ts"
import { cn } from "@/lib/utils"

const TONES: Record<Tone, string> = {
  plain: "text-text-body",
  heading: "text-text-primary",
  action: "text-accent-text",
  marker: "text-text-dim",
  unsure: "rounded-sm bg-warning/25 text-warning-text",
  "unsure-bracket": "text-warning-text/60"
}

// Shared by the textarea and the coloured layer behind it, so both wrap lines identically.
const TEXT = "px-4 py-3.5 text-lg leading-7 whitespace-pre-wrap [overflow-wrap:anywhere]"

type Props = Omit<ComponentProps<"textarea">, "value" | "onChange" | "className"> & {
  readonly value: string
  readonly onChange: (value: string) => void
}

/**
 * The Resep box: a plain textarea whose own text is transparent, over a layer that draws the same
 * text coloured (headings, → actions, list dashes, amber [?word]). Only colours change, never the font,
 * so the caret stays on the letters. The layer also sets the height, so the box grows as you type.
 */
export function RecipeTextBox({ value, onChange, ...props }: Props) {
  return (
    <div className="grid rounded-lg border border-input bg-surface transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
      <div aria-hidden className={cn(TEXT, "pointer-events-none col-start-1 row-start-1 min-h-70")}>
        {value.split("\n").map((line, i) => (
          <span key={i}>
            {i > 0 && "\n"}
            {colourLine(line).map((piece, j) => (
              <span key={j} className={TONES[piece.tone]}>
                {piece.text}
              </span>
            ))}
          </span>
        ))}
        {/* A trailing newline needs a line of its own to take space. */}
        {"\n "}
      </div>
      <textarea
        {...props}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          TEXT,
          "col-start-1 row-start-1 resize-none overflow-hidden bg-transparent text-transparent caret-text-primary outline-none selection:bg-accent-glow/30 selection:text-transparent placeholder:text-text-dim"
        )}
      />
    </div>
  )
}
