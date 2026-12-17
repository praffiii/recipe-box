import { SparkleIcon, StarIcon, WhatsappLogoIcon } from "@phosphor-icons/react"
import { createFileRoute, Link } from "@tanstack/react-router"
import type { ReactNode } from "react"
import type { Recipe } from "../../shared/api.ts"
import { photoUrl } from "../../shared/api.ts"
import { BottomNav } from "../components/BottomNav.tsx"
import { DesktopHome } from "../components/DesktopHome.tsx"
import { Greeting } from "../components/Greeting.tsx"
import { HomeTabs } from "../components/HomeTabs.tsx"
import { NoRecipes } from "../components/NoRecipes.tsx"
import { Page } from "../components/Page.tsx"
import { monogram, whatsappLink } from "../format.ts"
import { loadHome } from "../home.ts"
import { useFavorite } from "../lib/useFavorite.ts"
import { useDesktop } from "../lib/useMediaQuery.ts"

// Screen 1, Hari ini: one recipe a day for the whole family, full screen. Always dark, like a photo viewer.
export const Route = createFileRoute("/")({
  staticData: { topBar: true },
  loader: () => loadHome(),
  component: Today
})

function Today() {
  const { today: recipe, recipes } = Route.useLoaderData()
  const desktop = useDesktop()
  if (desktop) return <DesktopHome today={recipe} recipes={recipes} tab="semua" />
  if (recipe === null) {
    return (
      <Page className="flex flex-col pb-32">
        <Greeting />
        <NoRecipes />
        <BottomNav active="beranda" />
      </Page>
    )
  }
  return <TodayRecipe recipe={recipe} />
}

function TodayRecipe({ recipe }: { readonly recipe: Recipe }) {
  const { favorite, toggle } = useFavorite(recipe)
  const photoId = recipe.photoIds[0]
  return (
    <div className="dark fixed inset-0 overflow-hidden bg-bg text-text-primary">
      {photoId === undefined ? (
        <div aria-hidden className="absolute inset-0 flex items-center justify-center bg-linear-to-b from-accent-glow/30 to-bg">
          <span className="text-[160px] font-bold tracking-[-0.05em] text-ink/8">{monogram(recipe.title)}</span>
        </div>
      ) : (
        <img src={photoUrl(photoId)} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      {/* Darkens the photo where text sits: the tabs at the top, the recipe at the bottom. */}
      <div aria-hidden className="absolute inset-0 bg-linear-to-b from-bg/55 via-bg/0 via-30% to-bg/95" />
      <div aria-hidden className="pointer-events-none absolute -top-55 left-1/2 h-90 w-130 -translate-x-1/2 rounded-full bg-accent-glow/22 blur-[60px]" />
      <div className="relative mx-auto flex h-full max-w-160 flex-col px-5 pt-[calc(env(safe-area-inset-top)+3.5rem)] pb-[calc(max(0.875rem,env(safe-area-inset-bottom))+6.5rem)]">
        <HomeTabs />
        <div className="mt-auto flex items-end gap-4">
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <Greeting className="text-text-body" />
            <p className="mt-2.5 flex items-center gap-1.5 rounded-md border border-accent-glow/40 bg-accent-glow/25 px-2.5 py-1 text-sm font-semibold text-accent-text">
              <SparkleIcon size={16} weight="bold" />
              Resep hari ini
            </p>
            <h1 className="mt-2.5 text-[44px] leading-[46px] font-bold tracking-[-0.035em] break-words">{recipe.title}</h1>
            <p className="mt-2.5 text-base text-text-muted">Ditulis {recipe.author}</p>
            <Link
              to="/resep/$id"
              params={{ id: recipe.id }}
              className="mt-3 flex h-11.5 items-center rounded-lg bg-text-primary px-5 text-[17px] font-bold text-bg transition hover:brightness-90"
            >
              Lihat resep
            </Link>
          </div>
          <div className="flex shrink-0 flex-col gap-4 pb-1">
            <SideAction label="Favorit" pressed={favorite} onClick={toggle}>
              <StarIcon size={26} weight={favorite ? "fill" : "regular"} className={favorite ? "text-star" : undefined} />
            </SideAction>
            <SideAction label="Kirim" href={whatsappLink(recipe)}>
              <WhatsappLogoIcon size={26} weight="fill" className="text-whatsapp" />
            </SideAction>
          </div>
        </div>
      </div>
      <BottomNav active="beranda" />
    </div>
  )
}

type SideActionProps =
  | { readonly label: string; readonly children: ReactNode; readonly pressed: boolean; readonly onClick: () => void; readonly href?: undefined }
  | { readonly label: string; readonly children: ReactNode; readonly href: string; readonly pressed?: undefined; readonly onClick?: undefined }

/** A round see-through ("glass") button over the photo, with its label under it. */
function SideAction({ label, children, ...action }: SideActionProps) {
  const circle = "flex size-13 items-center justify-center rounded-full border border-ink/25 bg-bg/35 backdrop-blur-md"
  const body = (
    <>
      <span className={circle}>{children}</span>
      <span className="text-xs font-semibold text-text-primary">{label}</span>
    </>
  )
  const className = "flex flex-col items-center gap-1.5"
  return action.href === undefined ? (
    <button type="button" aria-pressed={action.pressed} onClick={action.onClick} className={className}>
      {body}
    </button>
  ) : (
    <a href={action.href} target="_blank" rel="noreferrer" aria-label={`${label} ke WhatsApp`} className={className}>
      {body}
    </a>
  )
}
