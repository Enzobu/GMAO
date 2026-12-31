import { useState } from "react"
import { isAxiosError } from "axios"

import { getIntervention, updateIntervention } from "@/api/interventions"
import { todayInputValue } from "@/lib/intervention-utils"
import { MileageWarningDialog } from "./components"
import { QuickActionDialog, type QuickAction } from "./QuickActionDialog"
import { StockMovementDialog, type StockMovement } from "./StockMovementDialog"

// Start / finish flow shared by the intervention cards and the detail page:
// date (and mileage) dialog, stock movements confirmation, mileage warning.
export function useQuickAction({
  isAdmin,
  onUpdated,
  onError,
}: Readonly<{
  isAdmin: boolean
  onUpdated: () => Promise<void>
  onError: (message: string) => void
}>) {
  const [quickAction, setQuickAction] = useState<QuickAction | null>(null)
  const [date, setDate] = useState(todayInputValue())
  const [mileage, setMileage] = useState("")
  const [isUpdating, setIsUpdating] = useState(false)
  const [stockConfirmationOpen, setStockConfirmationOpen] = useState(false)
  const [pendingStockMovements, setPendingStockMovements] =
    useState<StockMovement[]>([])
  const [mileageDialogMessage, setMileageDialogMessage] = useState("")
  const [mileageDialogOpen, setMileageDialogOpen] = useState(false)

  function open(action: QuickAction) {
    setQuickAction(action)
    setDate(todayInputValue())
    setMileage(
      action.type === "finish"
        ? String(
          action.intervention.vehicle.lastMileage
            ?? action.intervention.mileage
            ?? "",
        )
        : "",
    )
  }

  async function requestConfirmation() {
    if (!quickAction) return

    if (quickAction.type !== "finish") {
      await confirm(false)
      return
    }

    setIsUpdating(true)
    try {
      const latest = await getIntervention(quickAction.intervention.id)
      const movements = (latest.maintenanceParts ?? []).map((line, index) => ({
        id: String(line.id ?? index),
        name: typeof line.part === "string"
          ? `Pièce ${line.part.split("/").findLast(Boolean) ?? ""}`
          : line.part.partType.name,
        delta: line.quantity,
      })).filter((movement) => movement.delta > 0)

      setQuickAction({ ...quickAction, intervention: latest })
      setPendingStockMovements(movements)
      if (movements.length > 0) {
        setStockConfirmationOpen(true)
      } else {
        await confirm(false)
      }
    } catch (error_) {
      onError(errorMessage(error_))
    } finally {
      setIsUpdating(false)
    }
  }

  async function confirm(forceMileage = false) {
    if (!quickAction) return

    setIsUpdating(true)

    try {
      const patch = quickAction.type === "start"
        ? {
          status: "in_progress" as const,
          startedAt: date || null,
        }
        : {
          status: "completed" as const,
          finishedAt: date || null,
          mileage: Number(mileage),
        }

      await updateIntervention(quickAction.intervention.id, patch, forceMileage)
      await onUpdated()
      setQuickAction(null)
      setStockConfirmationOpen(false)
      setPendingStockMovements([])
      setMileageDialogOpen(false)
    } catch (error_) {
      setStockConfirmationOpen(false)
      if (
        isAxiosError(error_)
        && error_.response?.status === 409
        && /kilom[eé]trage/i.test(errorMessage(error_))
      ) {
        setMileageDialogMessage(errorMessage(error_))
        setMileageDialogOpen(true)
      } else {
        onError(errorMessage(error_))
      }
    } finally {
      setIsUpdating(false)
    }
  }

  const dialogs = (
    <>
      <QuickActionDialog
        action={quickAction}
        open={quickAction !== null && !stockConfirmationOpen && !mileageDialogOpen}
        date={date}
        mileage={mileage}
        isLoading={isUpdating}
        onDateChange={setDate}
        onMileageChange={setMileage}
        onOpenChange={(isOpen) => (
          !isOpen && !isUpdating && setQuickAction(null)
        )}
        onConfirm={() => void requestConfirmation()}
      />
      <StockMovementDialog
        open={stockConfirmationOpen}
        isLoading={isUpdating}
        movements={pendingStockMovements}
        onOpenChange={setStockConfirmationOpen}
        onConfirm={() => void confirm(false)}
      />
      <MileageWarningDialog
        open={mileageDialogOpen}
        message={mileageDialogMessage}
        isAdmin={isAdmin}
        isLoading={isUpdating}
        onOpenChange={setMileageDialogOpen}
        onForce={() => confirm(true)}
        forceLabel="Forcer"
      />
    </>
  )

  return { open, dialogs }
}

function errorMessage(error: unknown) {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | { detail?: string; description?: string; message?: string }
      | undefined

    return data?.detail
      ?? data?.description
      ?? data?.message
      ?? "Impossible de mettre à jour l’intervention."
  }

  return "Impossible de mettre à jour l’intervention."
}
