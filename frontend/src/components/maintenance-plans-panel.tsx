import { useState } from "react"
import type { FormEvent } from "react"
import { isAxiosError } from "axios"
import { Pencil, Plus, Trash2 } from "lucide-react"

import { getMaintenanceTypes } from "@/api/configuration"
import { getViolations } from "@/lib/api-errors"
import {
  createMaintenancePlan,
  deleteMaintenancePlan,
  updateMaintenancePlan,
} from "@/api/maintenance-plans"
import { ErrorMessage, Field } from "@/components/page-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { CustomSelect } from "@/components/ui/custom-select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MAX_INPUT_DATE, MIN_INPUT_DATE } from "@/lib/date-limits"
import { softDeleteDescription } from "@/lib/delete-description"
import { formatDate, formatNumber } from "@/lib/intervention-utils"
import {
  MAINTENANCE_PLAN_STATUSES,
  maintenancePlanIntervalLabel,
} from "@/lib/maintenance-plan-labels"
import type { ConfigurationItem } from "@/types/configuration"
import type { MaintenancePlan } from "@/types/maintenance-plan"

type PlanFormState = Readonly<{
  maintenanceTypeId: string
  intervalMileage: string
  intervalMonths: string
  lastDoneAt: string
  lastDoneMileage: string
}>

const EMPTY_FORM: PlanFormState = {
  maintenanceTypeId: "",
  intervalMileage: "",
  intervalMonths: "",
  lastDoneAt: "",
  lastDoneMileage: "",
}

const DEFAULT_ERROR = "Impossible d’enregistrer le plan d’entretien."

export function MaintenancePlansPanel({
  vehicleId,
  plans,
  canManage,
  onChanged,
}: Readonly<{
  vehicleId: number
  plans: MaintenancePlan[]
  canManage: boolean
  onChanged: () => void
}>) {
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editing, setEditing] = useState<MaintenancePlan | null>(null)
  const [form, setForm] = useState<PlanFormState>(EMPTY_FORM)
  const [types, setTypes] = useState<ConfigurationItem[]>([])
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [toDelete, setToDelete] = useState<MaintenancePlan | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const usedTypeIds = new Set(plans.map((plan) => plan.maintenanceType.id))
  const typeOptions = types
    .filter((type) => !usedTypeIds.has(type.id))
    .map((type) => ({ value: String(type.id), label: type.name }))

  async function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setIsFormOpen(true)

    try {
      setTypes(await getMaintenanceTypes())
    } catch {
      setFormError("Impossible de charger les types d’entretien.")
    }
  }

  function openEdit(plan: MaintenancePlan) {
    setEditing(plan)
    setForm({
      maintenanceTypeId: String(plan.maintenanceType.id),
      intervalMileage: plan.intervalMileage?.toString() ?? "",
      intervalMonths: plan.intervalMonths?.toString() ?? "",
      lastDoneAt: plan.lastDoneAt?.slice(0, 10) ?? "",
      lastDoneMileage: plan.lastDoneMileage?.toString() ?? "",
    })
    setFormError(null)
    setIsFormOpen(true)
  }

  function updateField(field: keyof PlanFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const validationError = validatePlanForm(form, editing === null)
    if (validationError) {
      setFormError(validationError)
      return
    }

    setIsSaving(true)
    setFormError(null)

    const payload = {
      intervalMileage: toNumberOrNull(form.intervalMileage),
      intervalMonths: toNumberOrNull(form.intervalMonths),
      lastDoneAt: form.lastDoneAt || null,
      lastDoneMileage: toNumberOrNull(form.lastDoneMileage),
    }

    try {
      if (editing) {
        await updateMaintenancePlan(editing.id, payload)
      } else {
        await createMaintenancePlan({
          ...payload,
          vehicle: `/api/vehicles/${vehicleId}`,
          maintenanceType: `/api/maintenance_types/${form.maintenanceTypeId}`,
        })
      }

      setIsFormOpen(false)
      onChanged()
    } catch (error) {
      setFormError(apiErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!toDelete) {
      return
    }

    setIsDeleting(true)
    setDeleteError(null)

    try {
      await deleteMaintenancePlan(toDelete.id)
      setToDelete(null)
      onChanged()
    } catch (error) {
      setDeleteError(apiErrorMessage(error, "Impossible de supprimer le plan."))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          Plans d’entretien
          {canManage && (
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              Ajouter un plan
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {plans.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            Aucun plan d’entretien défini pour ce véhicule.
          </div>
        ) : (
          <ul className="divide-y">
            {plans.map((plan) => (
              <PlanRow
                key={plan.id}
                plan={plan}
                canManage={canManage}
                onEdit={() => openEdit(plan)}
                onDelete={() => {
                  setDeleteError(null)
                  setToDelete(plan)
                }}
              />
            ))}
          </ul>
        )}
      </CardContent>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {editing ? "Modifier le plan" : "Ajouter un plan d’entretien"}
              </DialogTitle>
              <DialogDescription>
                Renseignez un intervalle en kilomètres, en mois, ou les deux.
                Le plan se met à jour tout seul quand une intervention du même
                type est terminée.
              </DialogDescription>
            </DialogHeader>
            {formError && <ErrorMessage>{formError}</ErrorMessage>}
            <div className="grid gap-4 md:grid-cols-2">
              {editing ? (
                <Field
                  label="Type d’entretien"
                  value={editing.maintenanceType.name}
                  onChange={() => undefined}
                  disabled
                />
              ) : (
                <CustomSelect
                  label="Type d’entretien"
                  value={form.maintenanceTypeId}
                  options={typeOptions}
                  onChange={(event) =>
                    updateField("maintenanceTypeId", event.target.value)
                  }
                  placeholder="Choisir un type"
                  required
                  wrapperClassName="md:col-span-2"
                />
              )}
              <Field
                label="Intervalle (km)"
                type="number"
                min="1"
                value={form.intervalMileage}
                onChange={(value) => updateField("intervalMileage", value)}
              />
              <Field
                label="Intervalle (mois)"
                type="number"
                min="1"
                value={form.intervalMonths}
                onChange={(value) => updateField("intervalMonths", value)}
              />
              <Field
                label="Réalisé le"
                type="date"
                min={MIN_INPUT_DATE}
                max={MAX_INPUT_DATE}
                value={form.lastDoneAt}
                onChange={(value) => updateField("lastDoneAt", value)}
              />
              <Field
                label="Réalisé à (km)"
                type="number"
                min="0"
                value={form.lastDoneMileage}
                onChange={(value) => updateField("lastDoneMileage", value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormOpen(false)}
                disabled={isSaving}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer le plan d’entretien"
        description={softDeleteDescription(
          toDelete?.maintenanceType.name ?? "Ce plan",
        )}
        error={deleteError}
        confirmLabel="Supprimer"
        isLoading={isDeleting}
        onOpenChange={(open) => !open && setToDelete(null)}
        onConfirm={handleDelete}
      />
    </Card>
  )
}

function PlanRow({
  plan,
  canManage,
  onEdit,
  onDelete,
}: Readonly<{
  plan: MaintenancePlan
  canManage: boolean
  onEdit: () => void
  onDelete: () => void
}>) {
  const status = MAINTENANCE_PLAN_STATUSES[plan.status]
    ?? MAINTENANCE_PLAN_STATUSES.unknown
  const nextDue = [
    plan.nextDueAt ? formatDate(plan.nextDueAt) : null,
    plan.nextDueMileage == null ? null : `${formatNumber(plan.nextDueMileage)} km`,
  ].filter(Boolean)

  return (
    <li className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="font-medium">{plan.maintenanceType.name}</span>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
        <div className="text-sm text-muted-foreground">
          {maintenancePlanIntervalLabel(plan)}
          {" · Prochaine échéance : "}
          {nextDue.length > 0 ? nextDue.join(" / ") : "à initialiser"}
        </div>
      </div>
      {canManage && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onEdit}
            aria-label={`Modifier le plan ${plan.maintenanceType.name}`}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDelete}
            aria-label={`Supprimer le plan ${plan.maintenanceType.name}`}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      )}
    </li>
  )
}

function toNumberOrNull(value: string) {
  return value === "" ? null : Number(value)
}

function validatePlanForm(form: PlanFormState, isCreation: boolean) {
  if (isCreation && !form.maintenanceTypeId) {
    return "Choisissez un type d’entretien."
  }

  if (!form.intervalMileage && !form.intervalMonths) {
    return "Renseignez un intervalle en kilomètres, en mois, ou les deux."
  }

  return null
}

function apiErrorMessage(error: unknown, fallback = DEFAULT_ERROR) {
  if (isAxiosError(error)) {
    const violations = getViolations(error)

    if (violations.length > 0) {
      return violations.map(({ message }) => message).join(" ")
    }

    const data = error.response?.data as
      | { detail?: string; description?: string; message?: string }
      | undefined

    return data?.detail ?? data?.description ?? data?.message ?? fallback
  }

  return fallback
}
