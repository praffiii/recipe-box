import { CaretLeftIcon, SunIcon, WhatsappLogoIcon } from "@phosphor-icons/react"
import { createFileRoute, Link, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router"
import { Effect } from "effect"
import { callApi } from "../../api.ts"
import { RecipeText } from "../../components/RecipeText.tsx"
import { Page } from "../../components/Page.tsx"
import { StickyBar } from "../../components/StickyBar.tsx"
import { buttonVariants } from "../../components/ui/button.tsx"
import { formatDay, whatsappLink } from "../../format.ts"
import { useWakeLock } from "../../lib/useWakeLock.ts"

// Screen 3, Halaman resep, as "3 · Halaman resep (tanpa foto)" in Figma: recipes have no photos yet.
// Ubah, Favorit and Mulai masak are in the design and come with those features.
export const Route = createFileRoute("/resep/$id")({
  loader: async ({ params: { id } }) => ({
    recipe: await callApi((client) =>
      client.recipes.get({ params: { id } }).pipe(Effect.catchTag("RecipeNotFound", () => Effect.succeed(null)))
    ),
    // Read once per load, not on every render.
    thisYear: new Date().getFullYear()
  }),
  component: RecipePage
})

function RecipePage() {
  const { recipe, thisYear } = Route.useLoaderData()
  const screenOn = useWakeLock()
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  const back = () => (canGoBack ? router.history.back() : void navigate({ to: "/" }))

  return (
    <Page className="flex flex-col gap-7 pb-32">
      <button
        type="button"
        aria-label="Kembali"
        onClick={back}
        className="-mb-3 flex size-11 items-center justify-center rounded-full border bg-surface text-text-primary transition-colors hover:bg-surface-2"
      >
        <CaretLeftIcon size={22} weight="bold" />
      </button>
      {recipe === null ? (
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-text-primary">Resep tidak ditemukan</h1>
          <p className="text-[17px] text-text-muted">Mungkin sudah dihapus.</p>
          <Link to="/" className={buttonVariants({ size: "xl", className: "mt-4" })}>
            Ke beranda
          </Link>
        </div>
      ) : (
        <>
          <header className="flex flex-col gap-3">
            {screenOn && (
              <p className="flex w-fit items-center gap-1.5 rounded-md border border-ink/10 bg-ink/6 py-1 pr-2.5 pl-2 text-sm font-medium text-text-muted">
                <SunIcon size={16} />
                Layar tetap nyala
              </p>
            )}
            <h1 className="text-[40px] leading-11 font-bold tracking-[-0.03em] break-words text-text-primary">{recipe.title}</h1>
            <p className="flex items-center gap-2.5 text-[17px] text-text-muted">
              <span
                aria-hidden
                className="flex size-7.5 shrink-0 items-center justify-center rounded-full bg-linear-to-b from-button-from to-button-to text-sm font-bold text-primary-foreground"
              >
                {recipe.author[0]?.toUpperCase()}
              </span>
              <span>
                Ditulis <span className="font-semibold text-text-primary">{recipe.author}</span> ·{" "}
                {formatDay(recipe.createdAt, thisYear)}
              </span>
            </p>
          </header>
          {recipe.text === "" ? (
            <p className="text-[17px] text-text-dim">Belum ada isi resep.</p>
          ) : (
            <RecipeText text={recipe.text} />
          )}
          <StickyBar>
            <a
              href={whatsappLink(recipe)}
              target="_blank"
              rel="noreferrer"
              className="flex h-14.5 flex-1 items-center justify-center gap-2.5 rounded-lg bg-whatsapp text-[19px] font-bold text-primary-foreground transition hover:brightness-105"
            >
              <WhatsappLogoIcon size={26} weight="fill" />
              Kirim ke WhatsApp
            </a>
          </StickyBar>
        </>
      )}
    </Page>
  )
}
