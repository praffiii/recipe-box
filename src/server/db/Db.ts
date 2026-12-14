import { D1Client } from "@effect/sql-d1"
import { String } from "effect"

/** D1 as the SqlClient. Code uses camelCase names; columns are snake_case. */
export const D1Live = (db: D1Database) =>
  D1Client.layer({ db, transformQueryNames: String.camelToSnake, transformResultNames: String.snakeToCamel })
