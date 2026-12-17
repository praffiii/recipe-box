import { env, exports } from "cloudflare:workers"
import { beforeEach, describe, expect, it } from "vitest"
import { DEV_EMAIL } from "./access.ts"

const api = (path: string, init?: RequestInit) => exports.default.fetch(`https://example.com${path}`, init)

const setName = (body: { readonly name: string; readonly email?: string }) =>
  api("/api/me", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })

const createRecipe = (body: { readonly title: string; readonly text: string }) =>
  api("/api/recipes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })

const updateRecipe = (id: string, body: { readonly title: string; readonly text: string }) =>
  api(`/api/recipes/${id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })

/** Marks a recipe deleted straight in D1, as if someone had deleted it. */
const markDeleted = (id: string) => env.DB.prepare("update recipe set deleted_at = 'x', deleted_by = 'x' where id = ?").bind(id).run()

const remove = (id: string) => api(`/api/recipes/${id}`, { method: "DELETE" })

const deleted = async () => (await api("/api/deleted")).json<Array<{ id: string; title: string; deletedBy: string }>>()

const star = (id: string, favorite: boolean) =>
  api(`/api/recipes/${id}/favorite`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ favorite }) })

const favorites = async () => (await (await api("/api/recipes")).json<Array<{ title: string; favorite: boolean }>>()).filter((r) => r.favorite).map((r) => r.title)

const created = async (body: { readonly title: string; readonly text: string }) => {
  const res = await createRecipe(body)
  expect(res.status).toBe(200)
  const { id } = await res.json<{ id: string }>()
  return id
}

/** Titles a search finds, sorted. */
const titles = async (q: string) =>
  (await (await api(`/api/recipes?q=${encodeURIComponent(q)}`)).json<Array<{ title: string }>>()).map((r) => r.title).toSorted()

const members = async () =>
  (await env.DB.prepare("select email, name from member order by email").all()).results

describe("api", () => {
  beforeEach(async () => {
    await env.DB.batch([env.DB.prepare("delete from member"), env.DB.prepare("delete from recipe")])
  })

  it("returns JSON 404 for an unknown API route", async () => {
    const res = await api("/api/does-not-exist")
    expect(res.status).toBe(404)
    expect(res.headers.get("content-type")).toContain("application/json")
  })

  it("returns the signed-in email, with no name before they pick one", async () => {
    const res = await api("/api/me")
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ email: DEV_EMAIL, name: null })
  })

  it("saves a trimmed name, and saving again replaces it", async () => {
    const first = await setName({ name: "  Mama Siti  " })
    expect(first.status).toBe(200)
    expect(await first.json()).toEqual({ email: DEV_EMAIL, name: "Mama Siti" })

    expect((await setName({ name: "Oma" })).status).toBe(200)
    expect(await (await api("/api/me")).json()).toEqual({ email: DEV_EMAIL, name: "Oma" })
    expect(await members()).toEqual([{ email: DEV_EMAIL, name: "Oma" }])
  })

  it("only ever writes the signed-in person's own name", async () => {
    expect((await setName({ name: "Papa", email: "someone-else@example.com" })).status).toBe(200)
    expect(await members()).toEqual([{ email: DEV_EMAIL, name: "Papa" }])
  })

  it.each([
    ["empty", ""],
    ["only spaces", "   "],
    ["longer than 30 characters", "x".repeat(31)]
  ])("rejects a name that is %s", async (_, name) => {
    expect((await setName({ name })).status).toBe(400)
    expect(await members()).toEqual([])
  })

  it("accepts a name of exactly 30 characters", async () => {
    expect((await setName({ name: "x".repeat(30) })).status).toBe(200)
  })

  describe("baru dihapus", () => {
    it("moves a deleted recipe to Baru dihapus, with who deleted it", async () => {
      await setName({ name: "Papa" })
      const id = await created({ title: "Kolak Pisang", text: "- pisang" })
      expect((await remove(id)).status).toBe(204)
      expect(await (await api("/api/recipes")).json()).toEqual([])
      expect((await api(`/api/recipes/${id}`)).status).toBe(404)
      expect(await deleted()).toEqual([{ id, title: "Kolak Pisang", deletedBy: "Papa", deletedAt: expect.any(String) }])
      expect((await remove(id)).status).toBe(404)
    })

    it("restores a recipe with its text", async () => {
      const id = await created({ title: "Kolak Pisang", text: "- pisang" })
      await remove(id)
      expect((await api(`/api/deleted/${id}/restore`, { method: "POST" })).status).toBe(204)
      expect(await deleted()).toEqual([])
      expect(await (await api(`/api/recipes/${id}`)).json()).toMatchObject({ title: "Kolak Pisang", text: "- pisang" })
      expect((await api(`/api/deleted/${id}/restore`, { method: "POST" })).status).toBe(404)
    })

    it("erases only recipes already in Baru dihapus", async () => {
      const id = await created({ title: "Kolak Pisang", text: "" })
      expect((await api(`/api/deleted/${id}`, { method: "DELETE" })).status).toBe(404)
      await remove(id)
      expect((await api(`/api/deleted/${id}`, { method: "DELETE" })).status).toBe(204)
      expect(await deleted()).toEqual([])
      expect((await env.DB.prepare("select count(*) as n from recipe").first())?.n).toBe(0)
    })
  })

  describe("favorites", () => {
    it("stars and unstars a recipe for the signed-in person only", async () => {
      const id = await created({ title: "Rendang Nenek", text: "" })
      await created({ title: "Sop Buntut", text: "" })
      // Someone else's star doesn't show as ours.
      await env.DB.prepare("insert into recipe_favorite (recipe_id, email) values (?, 'mama@example.com')").bind(id).run()
      expect(await favorites()).toEqual([])

      expect((await star(id, true)).status).toBe(204)
      expect((await star(id, true)).status).toBe(204)
      expect(await favorites()).toEqual(["Rendang Nenek"])
      expect(await (await api(`/api/recipes/${id}`)).json()).toMatchObject({ favorite: true })

      expect((await star(id, false)).status).toBe(204)
      expect(await favorites()).toEqual([])
    })

    it("can't star a missing or deleted recipe", async () => {
      const id = await created({ title: "Kue Bawang", text: "" })
      await markDeleted(id)
      expect((await star(id, true)).status).toBe(404)
      expect((await star("nope", true)).status).toBe(404)
    })
  })

  describe("recipes", () => {
    it("saves a recipe with only a title", async () => {
      const id = await created({ title: "  Rendang Nenek ", text: "" })
      const res = await api(`/api/recipes/${id}`)
      expect(res.status).toBe(200)
      expect(await res.json()).toMatchObject({ id, title: "Rendang Nenek", text: "", author: "dev" })
    })

    it("keeps the recipe text exactly, apart from surrounding blank lines", async () => {
      const text = "Bahan lapisan hijau:\n- 3 butir telur\n→ aduk\n\n  sejumput garam"
      const id = await created({ title: "Lumpur Surga", text: `\n${text}\n\n` })
      expect(await (await api(`/api/recipes/${id}`)).json()).toMatchObject({ text })
    })

    it("lists recipes newest first under the author's chosen name", async () => {
      await created({ title: "Sop Buntut", text: "" })
      await created({ title: "Gado-gado", text: "" })
      await setName({ name: "Mama" })
      // Same-millisecond inserts would tie; make the order explicit.
      await env.DB.prepare("update recipe set created_at = '2026-01-01T00:00:00.000Z' where title = 'Sop Buntut'").run()

      const list = await (await api("/api/recipes")).json()
      expect(list).toEqual([
        { id: expect.any(String), title: "Gado-gado", author: "Mama", favorite: false },
        { id: expect.any(String), title: "Sop Buntut", author: "Mama", favorite: false }
      ])
    })

    it("searches titles and recipe text, ignoring case", async () => {
      await created({ title: "Rendang Nenek", text: "- 1 kg daging sapi" })
      await created({ title: "Sop Buntut", text: "- buntut SAPI\n- wortel" })
      await created({ title: "Gado-gado", text: "- kacang" })
      expect(await titles("rendang")).toEqual(["Rendang Nenek"])
      expect(await titles("sapi")).toEqual(["Rendang Nenek", "Sop Buntut"])
      expect(await titles("  WORTEL ")).toEqual(["Sop Buntut"])
      expect(await titles("")).toHaveLength(3)
    })

    it("treats % and _ in a search as plain characters", async () => {
      await created({ title: "Kue 100%", text: "" })
      await created({ title: "Kue biasa", text: "" })
      const res = await api(`/api/recipes?q=${encodeURIComponent("100%")}`)
      expect(await res.json()).toEqual([{ id: expect.any(String), title: "Kue 100%", author: "dev", favorite: false }])
      expect(await (await api("/api/recipes?q=_")).json()).toEqual([])
    })

    it("hides deleted recipes from the list and the recipe page", async () => {
      const id = await created({ title: "Kue Bawang", text: "" })
      await markDeleted(id)
      expect(await (await api("/api/recipes")).json()).toEqual([])
      expect((await api(`/api/recipes/${id}`)).status).toBe(404)
    })

    it("lets anyone edit a recipe, keeping who added it", async () => {
      const id = await created({ title: "Sop Buntut", text: "- buntut" })
      await env.DB.prepare("update recipe set created_by = 'mama@example.com' where id = ?").bind(id).run()
      const res = await updateRecipe(id, { title: " Sop Buntut Mama ", text: "- buntut sapi\n" })
      expect(res.status).toBe(204)
      expect(await (await api(`/api/recipes/${id}`)).json()).toMatchObject({ title: "Sop Buntut Mama", text: "- buntut sapi", author: "mama" })
    })

    it("refuses an edit without a title, and edits of missing or deleted recipes", async () => {
      const id = await created({ title: "Kue Bawang", text: "" })
      expect((await updateRecipe(id, { title: " ", text: "" })).status).toBe(400)
      expect((await updateRecipe("nope", { title: "Kue", text: "" })).status).toBe(404)
      await markDeleted(id)
      expect((await updateRecipe(id, { title: "Kue", text: "" })).status).toBe(404)
    })

    it("answers 404 for a recipe that doesn't exist", async () => {
      const res = await api("/api/recipes/nope")
      expect(res.status).toBe(404)
      expect(await res.json()).toMatchObject({ _tag: "RecipeNotFound" })
    })

    it.each([
      ["has no title", { title: "  ", text: "isi" }],
      ["has a title over 100 characters", { title: "x".repeat(101), text: "" }],
      ["has text over 20,000 characters", { title: "Panjang", text: "x".repeat(20_001) }]
    ])("refuses a recipe that %s", async (_, body) => {
      expect((await createRecipe(body)).status).toBe(400)
      expect(await (await api("/api/recipes")).json()).toEqual([])
    })
  })
})
