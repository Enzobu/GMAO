import { VEHICLE_TAB_PARAM } from "@/lib/vehicle-tabs"
import type { DashboardItemType } from "@/types/dashboard"

const SEGMENTS: Record<
  Exclude<DashboardItemType, "maintenance_plan">,
  string
> = {
  maintenance: "interventions",
  insurance: "insurances",
  inspection: "inspections",
}

// Page of the item an activity line stands for. Null when the API sent no ids
// (the line then stays a plain, non-clickable block).
export function dashboardItemPath(item: {
  type: DashboardItemType
  id: number | null
  vehicleId: number | null
}): string | null {
  if (item.vehicleId === null) {
    return null
  }

  // A maintenance plan has no page of its own: it lives in the "Interventions"
  // tab of its vehicle.
  if (item.type === "maintenance_plan") {
    return `/vehicles/${item.vehicleId}?${VEHICLE_TAB_PARAM}=interventions`
  }

  if (item.id === null) {
    return null
  }

  return `/vehicles/${item.vehicleId}/${SEGMENTS[item.type]}/${item.id}`
}
