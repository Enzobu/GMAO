import type { Intervention, InterventionStatus } from "@/types/intervention"
import type { Vehicle } from "@/types/vehicle"
import { capitalizeFirstLetter } from "@/lib/text-format"

export const INTERVENTION_STATUSES: {
  value: InterventionStatus
  label: string
  variant: "destructive" | "outline" | "secondary"
}[] = [
  { value: "todo", label: "À faire", variant: "destructive" },
  { value: "in_progress", label: "En cours", variant: "outline" },
  { value: "completed", label: "Terminé", variant: "secondary" },
  { value: "cancelled", label: "Annulé", variant: "outline" },
]

export function interventionStatusLabel(value?: string | null) {
  return (
    INTERVENTION_STATUSES.find((status) => status.value === value)?.label ??
    "—"
  )
}

export function interventionStatusVariant(value?: string | null) {
  return (
    INTERVENTION_STATUSES.find((status) => status.value === value)?.variant ??
    "outline"
  )
}

export function formatDate(value?: string | null) {
  if (!value) return "—"
  return new Intl.DateTimeFormat("fr-FR").format(new Date(value))
}


export function formatNumber(value?: number | null) {
  return value == null ? "—" : new Intl.NumberFormat("fr-FR").format(value)
}

export function vehicleDisplayName(vehicle: Vehicle) {
  return (
    capitalizeFirstLetter(vehicle.name) ||
    [
      capitalizeFirstLetter(vehicle.brand),
      capitalizeFirstLetter(vehicle.model),
    ].join(" ").trim() ||
    vehicle.registration
  )
}

export function latestIntervention(interventions?: Intervention[]) {
  return interventions
    ?.filter((intervention) => !intervention.isDeleted)
    .sort((a, b) => {
      const latestB =
        b.finishedAt ?? b.startedAt ?? b.plannedAt ?? b.createdAt ?? ""
      const latestA =
        a.finishedAt ?? a.startedAt ?? a.plannedAt ?? a.createdAt ?? ""

      return String(latestB).localeCompare(String(latestA))
    })[0]
}

export function isPerformed(intervention: Intervention) {
  return Boolean(intervention.finishedAt)
}

// Today in the browser's time zone as a `YYYY-MM-DD` value for a date input.
export function todayInputValue() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

// Date input value (`YYYY-MM-DD`) from an API date: the date part is kept as is,
// without converting through the browser time zone (no day shift).
export function dateInputValue(value?: string | null) {
  return value ? value.slice(0, 10) : ""
}
