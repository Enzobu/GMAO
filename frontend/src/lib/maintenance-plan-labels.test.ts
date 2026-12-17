import { describe, expect, it } from "vitest"

import {
  MAINTENANCE_PLAN_STATUSES,
  maintenancePlanIntervalLabel,
} from "@/lib/maintenance-plan-labels"

// Intl uses a narrow no-break space as thousands separator in fr-FR.
const normalize = (value: string) => value.replace(/\s/g, " ")

describe("maintenancePlanIntervalLabel", () => {
  it("describes a mileage and month interval", () => {
    expect(
      normalize(maintenancePlanIntervalLabel({ intervalMileage: 10000, intervalMonths: 12 })),
    ).toBe("Tous les 10 000 km ou 12 mois")
  })

  it("describes a single criterion", () => {
    expect(maintenancePlanIntervalLabel({ intervalMonths: 24 })).toBe("Tous les 24 mois")
    expect(
      normalize(maintenancePlanIntervalLabel({ intervalMileage: 20000, intervalMonths: null })),
    ).toBe("Tous les 20 000 km")
  })

  it("falls back to a dash without any interval", () => {
    expect(maintenancePlanIntervalLabel({})).toBe("—")
  })
})

describe("MAINTENANCE_PLAN_STATUSES", () => {
  it("covers every status exposed by the API with a label", () => {
    expect(Object.keys(MAINTENANCE_PLAN_STATUSES).sort()).toEqual(
      ["due_soon", "ok", "overdue", "unknown"],
    )
    expect(MAINTENANCE_PLAN_STATUSES.overdue).toEqual({
      label: "En retard",
      variant: "destructive",
    })
  })
})
