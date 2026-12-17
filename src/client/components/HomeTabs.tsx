import { Link } from "@tanstack/react-router"

const TABS = [
  { to: "/", label: "Hari ini" },
  { to: "/favorit", label: "Favorit" },
  { to: "/semua", label: "Semua" }
] as const

/** The home screen's tabs (underline style). */
export function HomeTabs() {
  return (
    <nav className="flex justify-center gap-6">
      {TABS.map((tab) => (
        <Link
          key={tab.to}
          to={tab.to}
          activeOptions={{ exact: true, includeSearch: false }}
          className="relative flex min-h-11 items-center text-[17px] font-semibold text-text-muted transition-colors after:absolute after:inset-x-[22%] after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-current after:opacity-0 hover:text-text-body data-[status=active]:text-text-primary data-[status=active]:after:opacity-100"
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}
