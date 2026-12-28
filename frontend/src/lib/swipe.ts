export type SwipeDirection = "next" | "previous"

// Below this travel, or when the gesture is not clearly horizontal, the touch is
// a tap or a vertical scroll and must not change tab.
const MIN_DISTANCE = 60
const HORIZONTAL_RATIO = 1.5

// Swiping left (finger moves to the left) goes to the next tab.
export function swipeDirection(dx: number, dy: number): SwipeDirection | null {
  if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * HORIZONTAL_RATIO) {
    return null
  }

  return dx < 0 ? "next" : "previous"
}

// A swipe that starts inside something that scrolls sideways (wide table, code
// block...) belongs to that element and must not switch tab.
export function isInHorizontalScroller(
  target: EventTarget | null,
  boundary: Element,
): boolean {
  let element = target instanceof Element ? target : null

  while (element && element !== boundary) {
    const overflowX = getComputedStyle(element).overflowX
    const scrolls = overflowX === "auto" || overflowX === "scroll"

    if (scrolls && element.scrollWidth > element.clientWidth) {
      return true
    }

    element = element.parentElement
  }

  return false
}

// Index reached from `current`, without wrapping around.
export function swipeTarget(
  direction: SwipeDirection,
  current: number,
  count: number,
): number {
  return direction === "next"
    ? Math.min(current + 1, count - 1)
    : Math.max(current - 1, 0)
}

// Width of the strip along the left screen edge from which a swipe opens the
// side menu. A bit wider than a few pixels so it is easy to hit with a thumb.
export const EDGE_ZONE_PX = 24

export function startsOnEdge(x: number): boolean {
  return x <= EDGE_ZONE_PX
}

// A swipe to the right that started on the left edge.
export function isEdgeSwipe(startX: number, dx: number, dy: number): boolean {
  return startsOnEdge(startX) && swipeDirection(dx, dy) === "previous"
}
