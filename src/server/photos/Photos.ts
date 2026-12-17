// The private R2 bucket of recipe photos. Bucket failures are unexpected, so they die.
import { Context, Effect, Layer } from "effect"

export interface StoredPhoto {
  readonly body: ReadableStream
  readonly contentType: string
}

interface PhotosService {
  readonly put: (key: string, bytes: Uint8Array, contentType: string) => Effect.Effect<void>
  /** The photo, or undefined when the key holds nothing. */
  readonly get: (key: string) => Effect.Effect<StoredPhoto | undefined>
  readonly remove: (keys: ReadonlyArray<string>) => Effect.Effect<void>
}

const make = (bucket: R2Bucket): PhotosService => ({
  put: (key, bytes, contentType) => Effect.promise(() => bucket.put(key, bytes, { httpMetadata: { contentType } })).pipe(Effect.asVoid),
  get: (key) =>
    Effect.promise(() => bucket.get(key)).pipe(
      Effect.map((object) =>
        object === null ? undefined : { body: object.body, contentType: object.httpMetadata?.contentType ?? "application/octet-stream" }
      )
    ),
  remove: (keys) => (keys.length === 0 ? Effect.void : Effect.promise(() => bucket.delete([...keys])))
})

export class Photos extends Context.Service<Photos, PhotosService>()("app/Photos") {
  static readonly layer = (bucket: R2Bucket) => Layer.succeed(Photos, make(bucket))
}

/** The longest photo the API stores. The phone shrinks photos to about 1600px first, so real ones are far smaller. */
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024

/** The image type from the file's first bytes, or undefined if it isn't a JPEG, PNG or WebP photo. */
export const imageType = (bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | undefined => {
  const starts = (offset: number, ...expected: ReadonlyArray<number>) => expected.every((byte, i) => bytes[offset + i] === byte)
  if (starts(0, 0xff, 0xd8, 0xff)) return "image/jpeg"
  if (starts(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png"
  // "RIFF" ... "WEBP"
  if (starts(0, 0x52, 0x49, 0x46, 0x46) && starts(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp"
  return undefined
}
