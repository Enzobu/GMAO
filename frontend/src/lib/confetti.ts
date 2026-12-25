import { canAnimate } from "@/lib/fun"

const COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#a855f7", "#ec4899"]
const COUNT = 140
const DURATION_MS = 2800

type Piece = {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rotation: number
  spin: number
}

// Fire-and-forget confetti on a temporary full-screen canvas (no dependency).
// Does nothing when the user asked for reduced motion or without a canvas.
export function launchConfetti(): void {
  if (typeof document === "undefined" || !canAnimate()) {
    return
  }

  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")

  if (!context) {
    return
  }

  canvas.width = globalThis.innerWidth
  canvas.height = globalThis.innerHeight
  canvas.setAttribute("aria-hidden", "true")
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100"
  document.body.append(canvas)

  const pieces: Piece[] = Array.from({ length: COUNT }, () => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * 120,
    y: canvas.height * 0.35,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 12 - 4,
    size: 5 + Math.random() * 6,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.4,
  }))
  const start = performance.now()

  function frame(now: number) {
    const elapsed = now - start

    if (!context || elapsed > DURATION_MS) {
      canvas.remove()
      return
    }

    context.clearRect(0, 0, canvas.width, canvas.height)
    context.globalAlpha = Math.min(1, (DURATION_MS - elapsed) / 600)

    for (const piece of pieces) {
      piece.vy += 0.35
      piece.vx *= 0.99
      piece.x += piece.vx
      piece.y += piece.vy
      piece.rotation += piece.spin
      context.save()
      context.translate(piece.x, piece.y)
      context.rotate(piece.rotation)
      context.fillStyle = piece.color
      context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2)
      context.restore()
    }

    requestAnimationFrame(frame)
  }

  requestAnimationFrame(frame)
}
