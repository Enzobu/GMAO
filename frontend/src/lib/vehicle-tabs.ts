// Tabs of the vehicle page. They only apply below the `lg` breakpoint: on large
// screens every section stays visible, so the page keeps its original layout.
export const VEHICLE_TABS = [
  { id: "general", label: "Général" },
  { id: "assurance", label: "Assurance et CT" },
  { id: "interventions", label: "Interventions" },
  { id: "documents", label: "Documents" },
] as const

export type VehicleTabId = (typeof VEHICLE_TABS)[number]["id"]

export const VEHICLE_TAB_PARAM = "onglet"

// An unknown or missing value falls back to the first tab instead of failing.
export function parseVehicleTab(value: string | null): VehicleTabId {
  return VEHICLE_TABS.find((tab) => tab.id === value)?.id ?? "general"
}

// Index of the tab reached with a keyboard key, or null for any other key.
export function nextTabIndex(
  key: string,
  current: number,
  count: number,
): number | null {
  switch (key) {
    case "ArrowRight":
      return (current + 1) % count
    case "ArrowLeft":
      return (current - 1 + count) % count
    case "Home":
      return 0
    case "End":
      return count - 1
    default:
      return null
  }
}

export function vehicleTabId(id: VehicleTabId) {
  return `vehicle-tab-${id}`
}

export function vehiclePanelId(id: VehicleTabId) {
  return `vehicle-panel-${id}`
}
