import { describe, expect, it } from "vitest"

import { swipeDirection, swipeTarget } from "@/lib/swipe"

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
