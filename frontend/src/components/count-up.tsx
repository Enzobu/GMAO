import { useLayoutEffect, useRef } from "react"

import { canAnimate } from "@/lib/fun"

const DURATION_MS = 900

// A number that counts up like an odometer when it appears. Without animation
// (reduced motion, unit tests) it renders as plain text.
export function CountUp({
  value,
  format = (current) => String(current),
}: Readonly<{ value: number; format?: (current: number) => string }>) {
  const node = useRef<HTMLSpanElement | null>(null)
  const animate = canAnimate()

  useLayoutEffect(() => {
    const element = node.current

    if (!animate || !element) {
      return
    }

    element.textContent = format(0)
    const start = performance.now()
    let frameId = 0

    function frame(now: number) {
      const progress = Math.min(1, (now - start) / DURATION_MS)
      const eased = 1 - (1 - progress) ** 3

      element!.textContent = format(Math.round(value * eased))

      if (progress < 1) {
        frameId = requestAnimationFrame(frame)
      }
    }

    frameId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(frameId)
      element.textContent = format(value)
    }
  }, [animate, value, format])

  if (!animate) {
    return <>{format(value)}</>
  }

  // The moving digits are hidden from screen readers, which get the final value.
  return (
    <>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true" ref={node} />
    </>
  )
}
