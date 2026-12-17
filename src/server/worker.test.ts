import { env, exports } from "cloudflare:workers"
import { beforeEach, describe, expect, it } from "vitest"
import { DEV_EMAIL } from "./access.ts"
import { jakartaDay } from "./api/recipes.ts"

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

/** The start of a JPEG file: enough for the type check. */
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])

const addPhoto = (recipeId: string, bytes: Uint8Array) =>
  api(`/api/recipes/${recipeId}/photos`, { method: "POST", headers: { "content-type": "image/jpeg" }, body: bytes })

const photoIds = async (recipeId: string) => (await (await api(`/api/recipes/${recipeId}`)).json<{ photoIds: Array<string> }>()).photoIds

/** The photo files stored for one recipe. */
const r2Keys = async (recipeId: string) => (await env.PHOTOS.list({ prefix: `recipes/${recipeId}/` })).objects.map((object) => object.key)

const today = async () => (await api("/api/today")).json<{ title: string } | null>()

const readPhoto = (photo: string) =>
  api("/api/read", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ photo }) })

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
      expect(await deleted()).toEqual([{ id, title: "Kolak Pisang", photoId: null, deletedBy: "Papa", deletedAt: expect.any(String) }])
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

    it("keeps the photos of a deleted recipe until it is erased, then removes the files", async () => {
      const id = await created({ title: "Nasi Goreng", text: "" })
      const { id: photoId } = await (await addPhoto(id, JPEG)).json<{ id: string }>()
      await remove(id)
      expect(await deleted()).toMatchObject([{ id, photoId }])
      expect((await api(`/api/photos/${photoId}`)).status).toBe(200)
      expect((await api(`/api/deleted/${id}/restore`, { method: "POST" })).status).toBe(204)
      expect(await photoIds(id)).toEqual([photoId])

      await remove(id)
      expect(await r2Keys(id)).toHaveLength(1)
      expect((await api(`/api/deleted/${id}`, { method: "DELETE" })).status).toBe(204)
      expect(await r2Keys(id)).toEqual([])
      expect((await api(`/api/photos/${photoId}`)).status).toBe(404)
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

  describe("photos", () => {
    it("stores photos in the order added and serves them through the API", async () => {
      const id = await created({ title: "Lumpur Surga", text: "" })
      const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9])
      const first = await addPhoto(id, JPEG)
      expect(first.status).toBe(200)
      const { id: firstId } = await first.json<{ id: string }>()
      const { id: secondId } = await (await addPhoto(id, png)).json<{ id: string }>()

      expect(await photoIds(id)).toEqual([firstId, secondId])
      expect(await (await api("/api/recipes")).json()).toMatchObject([{ id, photoId: firstId }])

      const res = await api(`/api/photos/${secondId}`)
      expect(res.status).toBe(200)
      expect(res.headers.get("content-type")).toBe("image/png")
      expect(new Uint8Array(await res.arrayBuffer())).toEqual(png)
    })

    it("refuses an oversized upload before reading it", async () => {
      const id = await created({ title: "Lumpur Surga", text: "" })
      const declaredHuge = await api(`/api/recipes/${id}/photos`, {
        method: "POST",
        headers: { "content-type": "image/jpeg", "content-length": String(9 * 1024 * 1024) },
        body: JPEG
      })
      expect(declaredHuge.status).toBe(413)
      const bytes = new Uint8Array(5 * 1024 * 1024 + 1)
      bytes.set(JPEG)
      expect((await addPhoto(id, bytes)).status).toBe(400)
      expect(await photoIds(id)).toEqual([])
    })

    it("refuses files that aren't photos, and photos for missing recipes", async () => {
      const id = await created({ title: "Lumpur Surga", text: "" })
      const text = new TextEncoder().encode("<svg onload=alert(1)>")
      expect((await addPhoto(id, text)).status).toBe(400)
      expect((await addPhoto("nope", JPEG)).status).toBe(404)
      expect(await r2Keys(id)).toEqual([])
      expect(await r2Keys("nope")).toEqual([])
    })

    it("erases a removed photo and its file", async () => {
      const id = await created({ title: "Lumpur Surga", text: "" })
      const { id: photoId } = await (await addPhoto(id, JPEG)).json<{ id: string }>()
      expect((await api(`/api/photos/${photoId}`, { method: "DELETE" })).status).toBe(204)
      expect(await photoIds(id)).toEqual([])
      expect(await r2Keys(id)).toEqual([])
      expect((await api(`/api/photos/${photoId}`, { method: "DELETE" })).status).toBe(404)
    })
  })

  describe("dari foto", () => {
    it("reads a photo into a title and recipe text, storing nothing", async () => {
      const res = await readPhoto("data:image/jpeg;base64,/9j/4AAQ")
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ title: "Lumpur Surga", text: expect.stringContaining("[?pandan]") })
      expect(await (await api("/api/recipes")).json()).toEqual([])
    })

    it.each([["a web link", "https://example.com/a.jpg"], ["an SVG", "data:image/svg+xml;base64,PHN2Zz4="]])(
      "refuses %s",
      async (_, photo) => expect((await readPhoto(photo)).status).toBe(400)
    )

    it("saves the checked word without its [?] marker", async () => {
      const id = await created({ title: "Lumpur Surga", text: "- 1 sdt pasta [?pandan]\n- [?santan] kental" })
      expect(await (await api(`/api/recipes/${id}`)).json()).toMatchObject({ text: "- 1 sdt pasta pandan\n- santan kental" })
      await updateRecipe(id, { title: "Lumpur Surga", text: "- [?gula] pasir" })
      expect(await (await api(`/api/recipes/${id}`)).json()).toMatchObject({ text: "- gula pasir" })
    })
  })

  describe("resep hari ini", () => {
    it("is empty with no recipes", async () => {
      expect(await today()).toBeNull()
    })

    it("picks the same recipe all day, from those with photos", async () => {
      await created({ title: "Kue Bawang", text: "" })
      const id = await created({ title: "Nasi Goreng", text: "- nasi" })
      await created({ title: "Gado-gado", text: "" })
      expect(await today()).not.toBeNull()
      await addPhoto(id, JPEG)
      expect(await today()).toMatchObject({ id, title: "Nasi Goreng", text: "- nasi", photoIds: [expect.any(String)] })
      expect(await today()).toMatchObject({ id })
    })

    it("turns over at midnight in Jakarta", () => {
      expect(jakartaDay(Date.parse("2026-12-17T16:59:59Z"))).toBe(jakartaDay(Date.parse("2026-12-17T00:00:00Z")))
      expect(jakartaDay(Date.parse("2026-12-17T17:00:00Z"))).toBe(jakartaDay(Date.parse("2026-12-17T00:00:00Z")) + 1)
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
        { id: expect.any(String), title: "Gado-gado", author: "Mama", favorite: false, photoId: null, snippet: null },
        { id: expect.any(String), title: "Sop Buntut", author: "Mama", favorite: false, photoId: null, snippet: null }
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
      expect(await (await api("/api/recipes?q=wortel")).json()).toMatchObject([{ title: "Sop Buntut", snippet: "buntut SAPI, wortel" }])
    })

    it("treats % and _ in a search as plain characters", async () => {
      await created({ title: "Kue 100%", text: "" })
      await created({ title: "Kue biasa", text: "" })
      const res = await api(`/api/recipes?q=${encodeURIComponent("100%")}`)
      expect(await res.json()).toEqual([{ id: expect.any(String), title: "Kue 100%", author: "dev", favorite: false, photoId: null, snippet: null }])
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
