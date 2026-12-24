import { useRef, type KeyboardEvent, type ReactNode, type TouchEvent } from "react"

import {
  nextTabIndex,
  VEHICLE_TABS,
  vehiclePanelId,
  vehicleTabId,
  type VehicleTabId,
} from "@/lib/vehicle-tabs"
import { isInHorizontalScroller, swipeDirection, swipeTarget } from "@/lib/swipe"
import { cn } from "@/lib/utils"

// Shown below `lg` only: from `lg` up all the panels are visible at once.
export function VehicleTabsBar({
  active,
  onChange,
}: Readonly<{ active: VehicleTabId; onChange: (id: VehicleTabId) => void }>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const next = nextTabIndex(event.key, index, VEHICLE_TABS.length)

    if (next === null) {
      return
    }

    event.preventDefault()
    onChange(VEHICLE_TABS[next].id)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label="Sections du véhicule"
      className={cn(
        "-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4",
        "sm:-mx-6 sm:px-6 lg:hidden",
      )}
    >
      {VEHICLE_TABS.map((tab, index) => {
        const isActive = tab.id === active

        return (
          <button
            key={tab.id}
            ref={(element) => {
              refs.current[index] = element
            }}
            type="button"
            role="tab"
            id={vehicleTabId(tab.id)}
            aria-selected={isActive}
            aria-controls={vehiclePanelId(tab.id)}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-2.5 py-2 text-sm whitespace-nowrap",
              "outline-none transition-colors focus-visible:ring-2",
              "focus-visible:ring-ring",
              isActive
                ? "border-primary font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}

// Hidden (display: none, so also for screen readers) below `lg` unless active.
export function VehicleTabPanel({
  id,
  active,
  children,
}: Readonly<{
  id: VehicleTabId
  active: VehicleTabId
  children: React.ReactNode
}>) {
  return (
    <div
      role="tabpanel"
      id={vehiclePanelId(id)}
      aria-labelledby={vehicleTabId(id)}
      className={cn("space-y-5", id !== active && "hidden lg:block")}
    >
      {children}
    </div>
  )
}

// Swipe sideways on the content to change tab. Only below `lg`, where the tabs
// are shown; on large screens every panel is visible and nothing happens.
export function VehicleSwipeArea({
  active,
  onChange,
  children,
}: Readonly<{
  active: VehicleTabId
  onChange: (id: VehicleTabId) => void
  children: ReactNode
}>) {
  const start = useRef<{ x: number; y: number; ignored: boolean } | null>(null)

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0]

    start.current = event.touches.length === 1
      ? {
          x: touch.clientX,
          y: touch.clientY,
          ignored: isInHorizontalScroller(event.target, event.currentTarget),
        }
      : null
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const origin = start.current
    start.current = null

    if (!origin || origin.ignored || !globalThis.matchMedia("(max-width: 1023px)").matches) {
      return
    }

    const touch = event.changedTouches[0]
    const direction = swipeDirection(touch.clientX - origin.x, touch.clientY - origin.y)

    if (!direction) {
      return
    }

    const current = VEHICLE_TABS.findIndex((tab) => tab.id === active)
    const next = swipeTarget(direction, current, VEHICLE_TABS.length)

    if (next !== current) {
      onChange(VEHICLE_TABS[next].id)
    }
  }

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        start.current = null
      }}
      className="space-y-5"
    >
      {children}
    </div>
  )
}
