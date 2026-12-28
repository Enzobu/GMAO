import { describe, expect, it } from "vitest"

import { nextTabIndex, parseVehicleTab } from "@/lib/vehicle-tabs"

describe("parseVehicleTab", () => {
  it("returns a known tab", () => {
    expect(parseVehicleTab("documents")).toBe("documents")
    expect(parseVehicleTab("interventions")).toBe("interventions")
  })

  it("falls back to the first tab for a missing or unknown value", () => {
    expect(parseVehicleTab(null)).toBe("general")
    expect(parseVehicleTab("nope")).toBe("general")
    expect(parseVehicleTab("")).toBe("general")
  })
})

describe("nextTabIndex", () => {
  it("wraps around with the arrow keys", () => {
    expect(nextTabIndex("ArrowRight", 3, 4)).toBe(0)
    expect(nextTabIndex("ArrowLeft", 0, 4)).toBe(3)
    expect(nextTabIndex("ArrowRight", 1, 4)).toBe(2)
  })

  it("jumps to the ends with Home and End", () => {
    expect(nextTabIndex("Home", 2, 4)).toBe(0)
    expect(nextTabIndex("End", 0, 4)).toBe(3)
  })

  it("ignores other keys", () => {
    expect(nextTabIndex("Enter", 1, 4)).toBeNull()
  })
})
