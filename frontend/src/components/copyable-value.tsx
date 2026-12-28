import { useEffect, useRef, useState } from "react"

import { copyMessage } from "@/lib/fun"

const IDLE_RESET_MS = 4000

// Click to copy. Clicking again within a few seconds raises the "level" of the
// message, as when copying a username on Discord.
export function CopyableValue({
  value,
  label,
  className,
}: Readonly<{ value: string; label: string; className?: string }>) {
  const [count, setCount] = useState(0)
  const [failed, setFailed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current)
      }
    },
    [],
  )

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setFailed(false)
      setCount((current) => current + 1)
    } catch {
      setFailed(true)
    }

    if (timer.current) {
      clearTimeout(timer.current)
    }
    timer.current = setTimeout(() => {
      setCount(0)
      setFailed(false)
    }, IDLE_RESET_MS)
  }

  const message = failed ? "Copie impossible ici" : copyMessage(count)

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={() => void copy()}
        title={`Copier ${label}`}
        aria-label={`Copier ${label} : ${value}`}
        className={[
          "cursor-copy rounded-md outline-none focus-visible:ring-2",
          "focus-visible:ring-ring",
          className ?? "",
        ].join(" ")}
      >
        {value}
      </button>
      <span
        role="status"
        className={[
          "pointer-events-none absolute bottom-full left-0 z-10 mb-1",
          "rounded-md border bg-popover px-2 py-1 text-xs font-medium",
          "whitespace-nowrap text-popover-foreground shadow-md",
          message ? "animate-pop" : "hidden",
        ].join(" ")}
      >
        {message}
      </span>
    </span>
  )
}
