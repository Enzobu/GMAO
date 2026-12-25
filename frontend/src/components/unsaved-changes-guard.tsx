import { useEffect, useState } from "react"
import { useBlocker } from "react-router-dom"

import { Button } from "@/components/ui/button"

// Forms in dialogs (stock movement, add stock...) save on their own and close.
function isGuardedForm(form: HTMLFormElement): boolean {
  return !form.closest('[role="dialog"]') && !form.hasAttribute("data-no-unsaved-guard")
}

// Watches every form of the page (no per-page wiring): once a field is edited a
// bar asks to save. Trying to leave the page makes the bar shake and turn red,
// like Discord's settings. Must be mounted inside the data router and remounted
// (`key`) on each page so the state starts clean.
export function UnsavedChangesGuard() {
  const [form, setForm] = useState<HTMLFormElement | null>(null)
  const [attempts, setAttempts] = useState(0)
  const [seenLocation, setSeenLocation] = useState<unknown>(null)
  const isDirty = form !== null

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
  )

  // One more shake per blocked navigation attempt (state adjusted during render).
  if (blocker.state === "blocked" && blocker.location !== seenLocation) {
    setSeenLocation(blocker.location)
    setAttempts((current) => current + 1)
  }

  useEffect(() => {
    function markDirty(event: Event) {
      const target = event.target instanceof Element ? event.target.closest("form") : null

      if (target && isGuardedForm(target)) {
        setForm(target)
      }
    }

    function markSaved(event: Event) {
      if (event.target instanceof HTMLFormElement) {
        setForm((current) => (current === event.target ? null : current))
      }
    }

    document.addEventListener("input", markDirty, true)
    document.addEventListener("change", markDirty, true)
    document.addEventListener("submit", markSaved, true)

    return () => {
      document.removeEventListener("input", markDirty, true)
      document.removeEventListener("change", markDirty, true)
      document.removeEventListener("submit", markSaved, true)
    }
  }, [])

  useEffect(() => {
    if (!isDirty) {
      return
    }

    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ""
    }

    globalThis.addEventListener("beforeunload", warn)

    return () => globalThis.removeEventListener("beforeunload", warn)
  }, [isDirty])

  if (!isDirty) {
    return null
  }

  const isBlocked = blocker.state === "blocked"

  return (
    <div
      key={attempts}
      role={isBlocked ? "alert" : "status"}
      className={[
        "fixed inset-x-0 bottom-4 z-50 mx-auto flex w-[min(92vw,640px)]",
        "flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3",
        "text-sm font-medium shadow-lg",
        isBlocked
          ? "animate-shake border-destructive bg-destructive text-white dark:text-neutral-950"
          : "bg-card text-card-foreground",
      ].join(" ")}
    >
      <span>
        {isBlocked
          ? "Doucement ! Il reste des modifications non enregistrées."
          : "Attention : modifications non enregistrées !"}
      </span>
      <span className="flex gap-2">
        {isBlocked ? (
          <>
            <Button size="sm" variant="secondary" onClick={() => blocker.reset()}>
              Rester
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-current bg-transparent text-white hover:bg-white/15 hover:text-white dark:text-neutral-950 dark:hover:bg-black/10 dark:hover:text-neutral-950"
              onClick={() => blocker.proceed()}
            >
              Quitter quand même
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={() => form.requestSubmit()}>
            Sauvegarder
          </Button>
        )}
      </span>
    </div>
  )
}
