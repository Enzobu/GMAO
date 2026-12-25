import { describe, expect, it } from "vitest"

import {
  isEdgeSwipe,
  startsOnEdge,
  swipeDirection,
  swipeTarget,
} from "@/lib/swipe"

describe("swipeDirection", () => {
  it("maps a left swipe to next and a right swipe to previous", () => {
    expect(swipeDirection(-120, 5)).toBe("next")
    expect(swipeDirection(120, -5)).toBe("previous")
  })

  it("ignores short gestures", () => {
    expect(swipeDirection(-30, 0)).toBeNull()
    expect(swipeDirection(59, 0)).toBeNull()
  })

  it("ignores mostly vertical gestures", () => {
    expect(swipeDirection(-80, 70)).toBeNull()
    expect(swipeDirection(-80, 40)).toBe("next")
  })
})

describe("swipeTarget", () => {
  it("stops at both ends instead of wrapping", () => {
    expect(swipeTarget("next", 3, 4)).toBe(3)
    expect(swipeTarget("previous", 0, 4)).toBe(0)
    expect(swipeTarget("next", 1, 4)).toBe(2)
    expect(swipeTarget("previous", 2, 4)).toBe(1)
  })
})

describe("edge swipe", () => {
  it("only counts a rightward swipe that starts on the left edge", () => {
    

    expect(startsOnEdge(0)).toBe(true)
    expect(startsOnEdge(24)).toBe(true)
    expect(startsOnEdge(25)).toBe(false)
    expect(isEdgeSwipe(5, 90, 10)).toBe(true)
    expect(isEdgeSwipe(5, -90, 10)).toBe(false)
    expect(isEdgeSwipe(5, 30, 0)).toBe(false)
    expect(isEdgeSwipe(5, 80, 90)).toBe(false)
    expect(isEdgeSwipe(120, 90, 0)).toBe(false)
  })
})
