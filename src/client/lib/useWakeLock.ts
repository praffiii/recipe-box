import { useEffect, useState } from "react"

/**
 * Keeps the screen on while the component is shown, so a recipe stays readable while cooking.
 * Phones drop the lock when the app is hidden, so it is asked for again when the page is visible.
 * Returns whether the screen is being kept on; where a phone refuses (e.g. battery saver) it stays false.
 */
export const useWakeLock = (): boolean => {
  const [on, setOn] = useState(false)

  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let stopped = false

    const request = () => {
      if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return
      navigator.wakeLock.request("screen").then(
        (sentinel) => {
          if (stopped) return void sentinel.release()
          lock = sentinel
          setOn(true)
          sentinel.addEventListener("release", () => setOn(false))
        },
        () => setOn(false)
      )
    }

    request()
    document.addEventListener("visibilitychange", request)
    return () => {
      stopped = true
      document.removeEventListener("visibilitychange", request)
      void lock?.release()
    }
  }, [])

  return on
}
