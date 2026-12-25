import { useEffect } from "react"

import { isEdgeSwipe, startsOnEdge } from "@/lib/swipe"

// Calls `onSwipe` when a finger starts on the very left edge and swipes right,
// below `lg` only (the sidebar is always visible from `lg`). Nothing happens
// while `enabled` is false or another dialog is open.
export function useEdgeSwipe(onSwipe: () => void, enabled: boolean) {
  useEffect(() => {
    if (!enabled) {
      return
    }

    let start: { x: number; y: number } | null = null

    function handleStart(event: TouchEvent) {
      const touch = event.touches[0]

      start =
        event.touches.length === 1 &&
        startsOnEdge(touch.clientX) &&
        globalThis.matchMedia("(max-width: 1023px)").matches &&
        !document.querySelector('[role="dialog"]')
          ? { x: touch.clientX, y: touch.clientY }
          : null
    }

    function handleEnd(event: TouchEvent) {
      const origin = start
      start = null

      if (!origin) {
        return
      }

      const touch = event.changedTouches[0]

      if (isEdgeSwipe(origin.x, touch.clientX - origin.x, touch.clientY - origin.y)) {
        onSwipe()
      }
    }

    document.addEventListener("touchstart", handleStart, { passive: true })
    document.addEventListener("touchend", handleEnd, { passive: true })

    return () => {
      document.removeEventListener("touchstart", handleStart)
      document.removeEventListener("touchend", handleEnd)
    }
  }, [onSwipe, enabled])
}
