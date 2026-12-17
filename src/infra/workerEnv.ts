import { ACCESS_TEAM_DOMAIN } from "./constants.ts"

/**
 * The Worker's bindings. The Access bypass and the photo-reading fake exist only under `alchemy dev`:
 * a deployed Worker always verifies the Access JWT and gets the real AI binding.
 */
export function workerEnv<Db, Photos>(input: { readonly dev: true; readonly db: Db; readonly photos: Photos }): {
  DB: Db
  PHOTOS: Photos
  ACCESS_TEAM_DOMAIN: string
  ACCESS_AUD: "dev"
  ACCESS_DEV_BYPASS: "true"
  AI_FAKE: "true"
}
export function workerEnv<Db, Photos, Aud, Ai>(input: Deployed<Db, Photos, Aud, Ai>): {
  DB: Db
  PHOTOS: Photos
  ACCESS_TEAM_DOMAIN: string
  ACCESS_AUD: Aud
  AI: Ai
}
export function workerEnv<Db, Photos, Aud, Ai>(
  input: { readonly dev: true; readonly db: Db; readonly photos: Photos } | Deployed<Db, Photos, Aud, Ai>
) {
  return input.dev
    ? { DB: input.db, PHOTOS: input.photos, ACCESS_TEAM_DOMAIN, ACCESS_AUD: "dev", ACCESS_DEV_BYPASS: "true", AI_FAKE: "true" }
    : { DB: input.db, PHOTOS: input.photos, ACCESS_TEAM_DOMAIN, ACCESS_AUD: input.aud, AI: input.ai }
}

interface Deployed<Db, Photos, Aud, Ai> {
  readonly dev: false
  readonly db: Db
  readonly photos: Photos
  readonly aud: Aud
  readonly ai: Ai
}
