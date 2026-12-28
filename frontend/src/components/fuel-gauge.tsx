import { useEffect, useState } from "react"

import { canAnimate, needleAngle } from "@/lib/fun"

// Fuel gauge for the share of up-to-date vehicles: E on the left, F on the
// right, the needle swings in from empty when the card appears.
export function FuelGauge({ percentage }: Readonly<{ percentage: number }>) {
  const [angle, setAngle] = useState(() =>
    canAnimate() ? needleAngle(0) : needleAngle(percentage),
  )

  useEffect(() => {
    const frame = requestAnimationFrame(() => setAngle(needleAngle(percentage)))

    return () => cancelAnimationFrame(frame)
  }, [percentage])

  return (
    <svg
      viewBox="0 0 100 58"
      role="img"
      aria-label={`Jauge : ${percentage} % des véhicules à jour`}
      className="mt-1 h-10 w-20 text-muted-foreground"
    >
      <path
        d="M 10 50 A 40 40 0 0 1 90 50"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M 10 50 A 40 40 0 0 1 90 50"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="8"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray={`${Math.min(100, Math.max(0, percentage))} 100`}
      />
      <g
        style={{
          transform: `rotate(${angle}deg)`,
          transformOrigin: "50px 50px",
          transition: "transform 900ms cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      >
        <line x1="50" y1="50" x2="50" y2="18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="50" cy="50" r="4" fill="currentColor" />
      <text x="6" y="58" fontSize="10" fill="currentColor">E</text>
      <text x="88" y="58" fontSize="10" fill="currentColor">F</text>
    </svg>
  )
}
