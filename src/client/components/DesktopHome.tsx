import { SparkleIcon, StarIcon, TrashIcon, WhatsappLogoIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import type { Recipe, RecipeSummary } from "../../shared/api.ts"
import { photoUrl } from "../../shared/api.ts"
import { monogram, whatsappLink } from "../format.ts"
import { useFavorite } from "../lib/useFavorite.ts"
import { EmptyState } from "./EmptyState.tsx"
import { Greeting } from "./Greeting.tsx"
import { NoMatch } from "./NoMatch.tsx"
import { NoRecipes } from "./NoRecipes.tsx"
import { RecipeTile } from "./RecipeTile.tsx"

interface Props {
  readonly today: Recipe | null
  readonly recipes: ReadonlyArray<RecipeSummary>
  readonly tab: "favorit" | "semua"
  /** The top-bar search, which filters the grid in place. */
  readonly q?: string | undefined
}

/**
 * D1, Beranda on a computer: the greeting, "Resep hari ini" as a wide banner, then Favorit / Semua
 * resep tabs over a four-column grid. Hari ini, Favorit and Semua all show this page from 1024px.
 */
export function DesktopHome({ today, recipes, tab, q }: Props) {
  const favorites = recipes.filter((recipe) => recipe.favorite)
  const shown = tab === "favorit" ? favorites : recipes
  const searching = q !== undefined

  if (today === null && recipes.length === 0 && !searching) {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-4.25rem)] max-w-160 flex-col px-10 pt-10">
        <Greeting />
        <NoRecipes />
      </main>
    )
  }

  return (
    <main className="mx-auto flex max-w-300 flex-col px-10 pt-8 pb-16">
      {!searching && (
        <>
          <Greeting className="text-base" />
          {today !== null && <TodayBanner recipe={today} />}
        </>
      )}
      <nav className="mt-8 flex gap-7 border-b">
        <Tab to="/favorit" active={tab === "favorit"} label="Favorit" count={favorites.length} />
        <Tab to="/semua" active={tab === "semua"} label={searching ? `Hasil untuk "${q}"` : "Semua resep"} count={recipes.length} />
      </nav>
      {shown.length === 0 ? (
        <div className="mx-auto w-full max-w-110 py-16">
          {tab === "favorit" ? (
            <EmptyState
              icon={<StarIcon size={42} />}
              title="Belum ada favorit"
              body="Klik bintang di halaman resep. Resepnya nanti muncul di sini, jadi tidak perlu dicari lagi."
            />
          ) : (
            <NoMatch query={q ?? ""} />
          )}
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-4 gap-5">
          {shown.map((recipe) => (
            <li key={recipe.id}>
              <RecipeTile recipe={recipe} />
            </li>
          ))}
        </ul>
      )}
      <Link to="/baru-dihapus" className="mt-8 flex min-h-11 items-center gap-2 self-start text-[15px] font-medium text-text-muted hover:text-text-primary">
        <TrashIcon size={18} />
        Baru dihapus
      </Link>
    </main>
  )
}

function Tab({ to, active, label, count }: { readonly to: "/favorit" | "/semua"; readonly active: boolean; readonly label: string; readonly count: number }) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={`-mb-px flex min-h-11 items-center gap-2 border-b-2 text-[17px] font-semibold transition-colors ${
        active ? "border-text-primary text-text-primary" : "border-transparent text-text-muted hover:text-text-body"
      }`}
    >
      {label}
      <span className="text-sm font-medium text-text-dim tabular-nums">{count}</span>
    </Link>
  )
}

/** "Resep hari ini" as a wide photo banner. Always dark, like the phone's Hari ini. */
function TodayBanner({ recipe }: { readonly recipe: Recipe }) {
  const { favorite, toggle } = useFavorite(recipe)
  const photoId = recipe.photoIds[0]
  const glass = "flex size-11 items-center justify-center rounded-lg border border-ink/20 bg-bg/40 backdrop-blur-md transition hover:bg-bg/60"
  return (
    <section className="dark relative mt-5 flex h-80 overflow-hidden rounded-2xl border bg-bg text-text-primary">
      {photoId === undefined ? (
        <div aria-hidden className="absolute inset-0 flex items-center justify-end bg-linear-to-br from-accent-glow/35 to-bg pr-20">
          <span className="text-[200px] font-bold tracking-[-0.05em] text-ink/8">{monogram(recipe.title)}</span>
        </div>
      ) : (
        <img src={photoUrl(photoId)} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-bg/85 via-bg/45 via-50% to-bg/0" />
      <div className="relative flex max-w-140 flex-col items-start justify-center gap-3 px-10">
        <p className="flex items-center gap-1.5 rounded-md border border-accent-glow/40 bg-accent-glow/25 px-2.5 py-1 text-sm font-semibold text-accent-text">
          <SparkleIcon size={16} weight="bold" />
          Resep hari ini
        </p>
        <h1 className="line-clamp-2 text-[56px] leading-15 font-bold tracking-[-0.035em] break-words">{recipe.title}</h1>
        <p className="text-base text-text-body">Ditulis {recipe.author}</p>
        <div className="mt-2 flex gap-2.5">
          <Link
            to="/resep/$id"
            params={{ id: recipe.id }}
            className="flex h-11 items-center rounded-lg bg-text-primary px-5 text-base font-bold text-bg transition hover:brightness-90"
          >
            Lihat resep
          </Link>
          <button type="button" aria-label="Favorit" aria-pressed={favorite} onClick={toggle} className={glass}>
            <StarIcon size={20} weight={favorite ? "fill" : "regular"} className={favorite ? "text-star" : undefined} />
          </button>
          <a href={whatsappLink(recipe)} target="_blank" rel="noreferrer" aria-label="Kirim ke WhatsApp" className={glass}>
            <WhatsappLogoIcon size={20} weight="fill" className="text-whatsapp" />
          </a>
        </div>
      </div>
    </section>
  )
}
