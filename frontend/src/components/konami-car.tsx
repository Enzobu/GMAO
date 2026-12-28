import { useEffect, useRef, useState } from "react"

import {
  advanceKonami,
  isKonamiComplete,
  prefersReducedMotion,
} from "@/lib/fun"

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  )
}

// ↑ ↑ ↓ ↓ ← → ← → B A : a little car drives across the bottom of the screen.
export function KonamiCar() {
  const progress = useRef(0)
  const [run, setRun] = useState(0)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isTyping(event.target)) {
        return
      }

      progress.current = advanceKonami(progress.current, event.key)

      if (isKonamiComplete(progress.current)) {
        progress.current = 0
        setRun((current) => current + 1)
      }
    }

    globalThis.addEventListener("keydown", handleKeyDown)

    return () => globalThis.removeEventListener("keydown", handleKeyDown)
  }, [])

  if (run === 0) {
    return null
  }

  return (
    <div
      key={run}
      role="status"
      aria-label="Vroum !"
      className={[
        "pointer-events-none fixed bottom-4 left-0 z-50 text-5xl select-none",
        prefersReducedMotion() ? "left-1/2 -translate-x-1/2" : "animate-drive",
      ].join(" ")}
    >
      🏎️💨
    </div>
  )
}
