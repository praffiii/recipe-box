// Reads a recipe photo with Workers AI, or with a deterministic fake under `alchemy dev` and in tests
// (no Cloudflare login, no quota).
import { Context, Effect, Layer, Schema } from "effect"
import type { JsonSchema } from "effect"
import { ReadFailed } from "../../shared/api.ts"
import { fromRawReply, MODEL, ReadReply, readJsonSchema, SYSTEM } from "./readRecipe.ts"

interface ReaderService {
  /** One photo, as a `data:image/...;base64,` URL, read into a title and recipe text. */
  readonly read: (photo: string) => Effect.Effect<ReadReply, ReadFailed>
}

type Content = string | ReadonlyArray<{ readonly type: "text"; readonly text: string } | { readonly type: "image_url"; readonly image_url: { readonly url: string } }>

/** What the code uses of the Workers AI binding. */
export interface Runner {
  readonly run: (
    model: typeof MODEL,
    inputs: {
      readonly messages: ReadonlyArray<{ readonly role: "system" | "user"; readonly content: Content }>
      readonly response_format: { readonly type: "json_schema"; readonly json_schema: JsonSchema.JsonSchema }
      readonly max_tokens: number
      readonly temperature: number
      readonly chat_template_kwargs: { readonly enable_thinking: boolean }
    }
  ) => Promise<{
    readonly response?: string | object | null
    readonly choices?: ReadonlyArray<{ readonly message?: { readonly content?: string | null } }>
  }>
}

const decodeObject = Schema.decodeUnknownOption(ReadReply)
const decodeString = Schema.decodeUnknownOption(Schema.fromJsonString(ReadReply))

/** Gemma answers as a chat completion (`choices[0].message.content`); other models put a parsed or string `response`. */
const toReply = (reply: Awaited<ReturnType<Runner["run"]>>): ReadReply | undefined => {
  const response = reply.response ?? reply.choices?.[0]?.message?.content
  if (typeof response === "string") {
    const decoded = decodeString(response)
    return decoded._tag === "Some" ? decoded.value : fromRawReply(response)
  }
  const decoded = decodeObject(response)
  return decoded._tag === "Some" ? decoded.value : undefined
}

const workersAi = (binding: Runner): ReaderService => ({
  read: (photo) =>
    Effect.tryPromise({
      try: () =>
        binding.run(MODEL, {
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: [{ type: "text", text: "Type out this recipe." }, { type: "image_url", image_url: { url: photo } }] }
          ],
          response_format: { type: "json_schema", json_schema: readJsonSchema },
          // A long notebook page; a reply cut off here would be invalid JSON.
          max_tokens: 4096,
          temperature: 0,
          // Thinking costs time and tokens for no better reading.
          chat_template_kwargs: { enable_thinking: false }
        }),
      catch: () => new ReadFailed()
    }).pipe(
      Effect.flatMap((reply) => {
        const read = toReply(reply)
        return read === undefined ? Effect.fail(new ReadFailed()) : Effect.succeed(read)
      }),
      // One more try for a flaky reply or a busy model.
      Effect.retry({ times: 1 })
    )
})

/** Deterministic: every photo reads as the same short recipe, with one unsure word. */
const fake: ReaderService = {
  read: () =>
    Effect.succeed({
      title: "Lumpur Surga",
      text: "Bahan lapisan hijau:\n- 3 butir telur\n- 100 gr gula pasir\n→ aduk\n- 250 ml santan\n- 1 sdt pasta [?pandan]"
    })
}

export class Reader extends Context.Service<Reader, ReaderService>()("app/Reader") {
  static readonly workersAi = workersAi
  /** Chosen when the layer is built: a deployed Worker without the binding fails loudly, never answers from the fake. */
  static readonly fromEnv = (env: { readonly AI?: Runner | undefined; readonly AI_FAKE?: string | undefined }) =>
    Layer.sync(Reader, () => {
      if (env.AI !== undefined) return workersAi(env.AI)
      if (env.AI_FAKE === "true") return fake
      throw new Error("The AI binding is missing: bind AI, or set AI_FAKE=true for dev and tests")
    })
}
