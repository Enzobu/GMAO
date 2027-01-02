import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { MIN_INPUT_DATE, MAX_INPUT_DATE } from "@/lib/date-limits"
import type { Intervention } from "@/types/intervention"

export type QuickAction = { type: "start" | "finish"; intervention: Intervention }

export function QuickActionDialog({
  action,
  open,
  date,
  mileage,
  isLoading,
  onDateChange,
  onMileageChange,
  onOpenChange,
  onConfirm,
}: Readonly<{
  action: QuickAction | null
  open: boolean
  date: string
  mileage: string
  isLoading: boolean
  onDateChange: (value: string) => void
  onMileageChange: (value: string) => void
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}>) {
  const isStart = action?.type === "start"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isStart
              ? "Démarrer l’intervention"
              : "Terminer l’intervention"}
          </DialogTitle>
          <DialogDescription>
            {isStart
              ? "Renseignez la date de début de l’intervention."
              : "Renseignez la date de fin de l’intervention."}
          </DialogDescription>
        </DialogHeader>
        <label className="grid gap-1.5 text-sm font-medium">
          <span>{isStart ? "Date de début" : "Date de fin"}</span>
          <Input
            type="date"
            min={MIN_INPUT_DATE}
            max={MAX_INPUT_DATE}
            value={date}
            onChange={(event) => onDateChange(event.target.value)}
            disabled={isLoading}
          />
        </label>
        {!isStart && (
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Kilométrage</span>
            <Input
              type="number"
              min="0"
              value={mileage}
              onChange={(event) => onMileageChange(event.target.value)}
              disabled={isLoading}
            />
          </label>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Annuler
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isLoading || !date || (!isStart && !mileage)}
          >
            {isLoading ? "Mise à jour..." : "Confirmer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
