import { useSyncExternalStore } from "react"

/** True while the CSS media query matches; follows window resizes. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches
  )
}

/** True from 1024px, where the computer layout (D1–D6) takes over. */
export const useDesktop = (): boolean => useMediaQuery("(min-width: 1024px)")
