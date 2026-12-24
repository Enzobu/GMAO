import type { DashboardItemType } from "@/types/dashboard"

const SEGMENTS: Record<DashboardItemType, string> = {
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
  if (item.id === null || item.vehicleId === null) {
    return null
  }

  return `/vehicles/${item.vehicleId}/${SEGMENTS[item.type]}/${item.id}`
}
