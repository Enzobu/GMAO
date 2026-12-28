import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type TouchEvent,
} from "react"

import {
  nextTabIndex,
  VEHICLE_TABS,
  vehiclePanelId,
  vehicleTabId,
  type VehicleTabId,
} from "@/lib/vehicle-tabs"
import {
  isInHorizontalScroller,
  startsOnEdge,
  swipeDirection,
  swipeTarget,
} from "@/lib/swipe"
import { cn } from "@/lib/utils"

// Shown below `lg` only: from `lg` up all the panels are visible at once.
export function VehicleTabsBar({
  active,
  onChange,
}: Readonly<{ active: VehicleTabId; onChange: (id: VehicleTabId) => void }>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const listRef = useRef<HTMLDivElement | null>(null)

  // The bar scrolls sideways: bring the active tab to the middle so it is never
  // half hidden, whatever changed it (swipe, click, keyboard, deep link). Only
  // the bar is scrolled, never the page (unlike scrollIntoView).
  useEffect(() => {
    const list = listRef.current
    const tab = refs.current[VEHICLE_TABS.findIndex((item) => item.id === active)]

    if (!list || !tab) {
      return
    }

    const reduceMotion = globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches

    list.scrollTo({
      left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2,
      behavior: reduceMotion ? "auto" : "smooth",
    })
  }, [active])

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
      ref={listRef}
      role="tablist"
      aria-label="Sections du véhicule"
      className={cn(
        "relative -mx-4 flex gap-1 overflow-x-auto border-b border-border px-4",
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
// Below `lg` the panels sit side by side in a sliding track (carousel). Inactive
// panels are collapsed and invisible while idle, so the page height follows the
// active panel; during a drag or the slide they stay visible, clipped, so the
// neighbour can be seen coming in. From `lg` up, every panel is stacked.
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
      className={cn(
        "space-y-5 max-lg:w-full max-lg:shrink-0",
        id !== active &&
          "max-lg:invisible max-lg:h-0 max-lg:overflow-hidden max-lg:group-data-[moving=true]/track:visible max-lg:group-data-[moving=true]/track:h-auto max-lg:group-data-[moving=true]/track:max-h-[70dvh]",
      )}
    >
      {children}
    </div>
  )
}

const SETTLE_MS = 300
const AXIS_LOCK_PX = 10
// Past the first/last tab the content follows the finger only a little.
const EDGE_RESISTANCE = 0.3

type Gesture = {
  x: number
  y: number
  axis: "undecided" | "horizontal" | "vertical"
}

// Carousel behaviour below `lg`: the content follows the finger, then slides to
// the neighbouring tab (or snaps back). The whole area is at least one screen
// high so a swipe also works on the empty space under a short tab.
export function VehicleSwipeArea({
  active,
  onChange,
  children,
}: Readonly<{
  active: VehicleTabId
  onChange: (id: VehicleTabId) => void
  children: ReactNode
}>) {
  const gesture = useRef<Gesture | null>(null)
  const [dragX, setDragX] = useState<number | null>(null)
  const [isSettling, setIsSettling] = useState(false)
  const index = VEHICLE_TABS.findIndex((tab) => tab.id === active)

  // Keep the slide state on for the duration of the transition, whatever
  // changed the tab (swipe, tab bar, keyboard). Adjusting state during render
  // is the React-approved way to react to a changed prop.
  const [seenIndex, setSeenIndex] = useState(index)

  if (seenIndex !== index) {
    setSeenIndex(index)
    setIsSettling(true)
  }

  useEffect(() => {
    if (!isSettling) {
      return
    }

    const timer = setTimeout(() => setIsSettling(false), SETTLE_MS)

    return () => clearTimeout(timer)
  }, [isSettling, index])

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0]
    const usable =
      event.touches.length === 1 &&
      globalThis.matchMedia("(max-width: 1023px)").matches &&
      // The left edge belongs to the side menu swipe.
      !startsOnEdge(touch.clientX) &&
      !isInHorizontalScroller(event.target, event.currentTarget)

    gesture.current = usable
      ? { x: touch.clientX, y: touch.clientY, axis: "undecided" }
      : null
  }

  function handleTouchMove(event: TouchEvent<HTMLDivElement>) {
    const current = gesture.current

    if (!current || current.axis === "vertical") {
      return
    }

    const touch = event.touches[0]
    const dx = touch.clientX - current.x
    const dy = touch.clientY - current.y

    if (current.axis === "undecided") {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < AXIS_LOCK_PX) {
        return
      }

      current.axis = Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical"

      if (current.axis === "vertical") {
        return
      }
    }

    const atEdge = (dx > 0 && index === 0) || (dx < 0 && index === VEHICLE_TABS.length - 1)
    setDragX(atEdge ? dx * EDGE_RESISTANCE : dx)
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const current = gesture.current
    gesture.current = null
    setDragX(null)

    if (!current || current.axis !== "horizontal") {
      return
    }

    const touch = event.changedTouches[0]
    const direction = swipeDirection(touch.clientX - current.x, touch.clientY - current.y)

    if (!direction) {
      return
    }

    const next = swipeTarget(direction, index, VEHICLE_TABS.length)

    if (next !== index) {
      onChange(VEHICLE_TABS[next].id)
    }
  }

  function cancel() {
    gesture.current = null
    setDragX(null)
  }

  const isDragging = dragX !== null

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={cancel}
      // pan-y: the browser keeps vertical scrolling, horizontal moves come to us.
      className="touch-pan-y max-lg:min-h-[70dvh] max-lg:overflow-x-clip"
    >
      <div
        data-moving={isDragging || isSettling}
        style={
          {
            "--tab-index": index,
            "--drag-x": `${dragX ?? 0}px`,
          } as CSSProperties
        }
        className={cn(
          "group/track space-y-5 max-lg:flex max-lg:items-start max-lg:gap-4 max-lg:space-y-0 max-lg:[transform:translateX(calc(var(--tab-index)*(-100%-1rem)+var(--drag-x)))]",
          !isDragging &&
            "max-lg:transition-transform max-lg:duration-300 max-lg:ease-out motion-reduce:transition-none",
        )}
      >
        {children}
      </div>
    </div>
  )
}
