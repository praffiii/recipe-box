import { callApi } from "./api.ts"

/** Hari ini, Favorit and Semua all load both, because on a computer each shows the banner and the grid (D1). */
export const loadHome = async (q?: string) => {
  const [today, recipes] = await Promise.all([
    callApi((client) => client.recipes.today()),
    callApi((client) => client.recipes.list({ query: q === undefined ? {} : { q } }))
  ])
  return { today, recipes }
}
