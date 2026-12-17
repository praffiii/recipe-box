import { Effect, Exit } from "effect"
import { describe, expect, it } from "vitest"
import { Reader } from "./Reader.ts"
import type { Runner } from "./Reader.ts"

const PHOTO = "data:image/jpeg;base64,/9j/"

/** A Workers AI binding that answers from `replies` in turn and records each call. */
const binding = (...replies: ReadonlyArray<Awaited<ReturnType<Runner["run"]>> | Error>) => {
  const calls: Array<Parameters<Runner["run"]>[1]> = []
  const runner: Runner = {
    run: (_model, inputs) => {
      calls.push(inputs)
      const reply = replies[calls.length - 1] ?? new Error("no more replies")
      return reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply)
    }
  }
  return { calls, reader: Reader.workersAi(runner) }
}

const content = (text: string) => ({ choices: [{ message: { content: text } }] })

describe("Reader.workersAi", () => {
  it("sends the photo as an image and reads the JSON reply", async () => {
    const { calls, reader } = binding(content(JSON.stringify({ title: "Lumpur Surga", text: "- 3 butir telur\n→ aduk" })))
    expect(await Effect.runPromise(reader.read(PHOTO))).toEqual({ title: "Lumpur Surga", text: "- 3 butir telur\n→ aduk" })
    expect(calls[0]?.messages[1]?.content).toContainEqual({ type: "image_url", image_url: { url: PHOTO } })
  })

  it("puts a reply that isn't JSON into the text, with no title", async () => {
    const { reader } = binding(content("  Bahan:\n- 1 kg daging\n"))
    expect(await Effect.runPromise(reader.read(PHOTO))).toEqual({ title: "", text: "Bahan:\n- 1 kg daging" })
  })

  it("tries once more, then fails with ReadFailed", async () => {
    const { calls, reader } = binding(new Error("3036: daily free allocation"), new Error("busy"))
    const exit = await Effect.runPromiseExit(reader.read(PHOTO))
    expect(calls).toHaveLength(2)
    expect(Exit.isFailure(exit) && JSON.stringify(exit.cause)).toContain("ReadFailed")
  })

  it("recovers when the second try works", async () => {
    const { reader } = binding(new Error("busy"), content(JSON.stringify({ title: "", text: "" })))
    expect(await Effect.runPromise(reader.read(PHOTO))).toEqual({ title: "", text: "" })
  })
})
