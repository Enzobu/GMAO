import { formatNumber } from "@/lib/intervention-utils"
import type {
  MaintenancePlan,
  MaintenancePlanStatus,
} from "@/types/maintenance-plan"

type BadgeVariant = "default" | "secondary" | "destructive" | "outline"

export const MAINTENANCE_PLAN_STATUSES: Record<
  MaintenancePlanStatus,
  { label: string; variant: BadgeVariant }
> = {
  unknown: { label: "À initialiser", variant: "outline" },
  ok: { label: "À jour", variant: "secondary" },
  due_soon: { label: "Bientôt dû", variant: "default" },
  overdue: { label: "En retard", variant: "destructive" },
}

export function maintenancePlanIntervalLabel(
  plan: Pick<MaintenancePlan, "intervalMileage" | "intervalMonths">,
) {
  const parts: string[] = []

  if (plan.intervalMileage) {
    parts.push(`${formatNumber(plan.intervalMileage)} km`)
  }

  if (plan.intervalMonths) {
    parts.push(`${plan.intervalMonths} mois`)
  }

  return parts.length > 0 ? `Tous les ${parts.join(" ou ")}` : "—"
}
