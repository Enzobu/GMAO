export type MaintenancePlanStatus = "unknown" | "ok" | "due_soon" | "overdue"

export interface MaintenancePlan {
  id: number
  maintenanceType: { id: number; name: string }
  intervalMileage?: number | null
  intervalMonths?: number | null
  lastDoneAt?: string | null
  lastDoneMileage?: number | null
  nextDueAt?: string | null
  nextDueMileage?: number | null
  status: MaintenancePlanStatus
}

export interface MaintenancePlanPayload {
  intervalMileage: number | null
  intervalMonths: number | null
  lastDoneAt: string | null
  lastDoneMileage: number | null
}

// The vehicle and the maintenance type can only be chosen at creation.
export interface MaintenancePlanCreatePayload extends MaintenancePlanPayload {
  vehicle: string
  maintenanceType: string
}
