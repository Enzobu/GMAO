import { describe, expect, it } from "vitest"

import { dashboardItemPath } from "./dashboard-links"

describe("dashboardItemPath", () => {
  it("links each item type to its page", () => {
    expect(dashboardItemPath({ type: "maintenance", id: 5, vehicleId: 2 }))
      .toBe("/vehicles/2/interventions/5")
    expect(dashboardItemPath({ type: "inspection", id: 6, vehicleId: 2 }))
      .toBe("/vehicles/2/inspections/6")
    expect(dashboardItemPath({ type: "insurance", id: 7, vehicleId: 3 }))
      .toBe("/vehicles/3/insurances/7")
  })

  it("returns null when an id is missing", () => {
    expect(dashboardItemPath({ type: "maintenance", id: null, vehicleId: 2 })).toBeNull()
    expect(dashboardItemPath({ type: "maintenance", id: 5, vehicleId: null })).toBeNull()
  })
})
