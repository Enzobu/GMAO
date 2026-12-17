import { api } from "@/api/client"
import type {
  MaintenancePlan,
  MaintenancePlanCreatePayload,
  MaintenancePlanPayload,
} from "@/types/maintenance-plan"

export async function createMaintenancePlan(
  payload: MaintenancePlanCreatePayload,
) {
  const response = await api.post<MaintenancePlan>(
    "/maintenance_plans",
    payload,
  )
  return response.data
}

export async function updateMaintenancePlan(
  id: number,
  payload: MaintenancePlanPayload,
) {
  const response = await api.patch<MaintenancePlan>(
    `/maintenance_plans/${id}`,
    payload,
    { headers: { "Content-Type": "application/merge-patch+json" } },
  )
  return response.data
}

export async function deleteMaintenancePlan(id: number) {
  await api.delete(`/maintenance_plans/${id}`)
}
