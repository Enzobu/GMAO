import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Check, Save } from "lucide-react"

import { getSuppliers } from "@/api/configuration"
import {
  createPurchaseOrder,
  getPurchaseOrder,
  updatePurchaseOrder,
} from "@/api/purchase-orders"
import { getVehicles } from "@/api/vehicles"
import { FormDocumentsField } from "@/components/form-documents-field"
import { FormPagePlaceholder } from "@/components/loading-placeholders"
import { LabelText } from "@/components/page-primitives"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CustomSelect } from "@/components/ui/custom-select"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { saveErrorMessage } from "@/lib/api-errors"
import {
  createDocumentFileInput,
  FILE_TOO_LARGE_MESSAGE,
  hasTooLargeDocument,
  selectedDocumentFiles,
  type DocumentFileInput,
  uploadParentDocuments,
} from "@/lib/form-documents"
import { dateInputValue, todayInputValue } from "@/lib/intervention-utils"
import { vehicleDisplayName } from "@/lib/part-utils"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import type { ConfigurationItem } from "@/types/configuration"
import type {
  PurchaseOrder,
  PurchaseOrderPayload,
} from "@/types/purchase-order"
import type { Vehicle } from "@/types/vehicle"

type OrderForm = {
  orderedAt: string
  supplierId: string
  reference: string
  notes: string
  vehicleIds: string[]
}

const SAVE_ERROR = [
  "Impossible d’enregistrer la commande.",
  "Vérifiez les champs saisis.",
].join(" ")

const DESTRUCTIVE_MESSAGE_CLASS =
  "rounded-lg border border-destructive/30 bg-destructive-soft p-4 " +
  "text-sm text-destructive"

function emptyForm(): OrderForm {
  return {
    orderedAt: todayInputValue(),
    supplierId: "",
    reference: "",
    notes: "",
    vehicleIds: [],
  }
}

export default function OrderFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isAdmin = useAuthStore(
    (state) => state.user?.roles.includes("ROLE_ADMIN") ?? false,
  )
  const isEditing = Boolean(id)
  const [form, setForm] = useState<OrderForm>(emptyForm)
  const [documentFiles, setDocumentFiles] = useState<DocumentFileInput[]>([
    createDocumentFileInput(),
  ])
  const [suppliers, setSuppliers] = useState<ConfigurationItem[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const [order, suppliersData, vehiclesData] = await Promise.all([
          id ? getPurchaseOrder(id) : Promise.resolve(null),
          getSuppliers(),
          getVehicles(),
        ])

        if (ignore) return

        setSuppliers(suppliersData)
        setVehicles(vehiclesData)
        if (order) setForm(orderToForm(order))
      } catch {
        if (!ignore) setError("Impossible de charger le formulaire.")
      } finally {
        if (!ignore) setIsLoading(false)
      }
    }

    void load()

    return () => {
      ignore = true
    }
  }, [id])

  useEffect(() => {
    if (error) {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }, [error])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setError(null)

    if (!isEditing && hasTooLargeDocument(documentFiles)) {
      setError(FILE_TOO_LARGE_MESSAGE)
      setIsSaving(false)

      return
    }

    try {
      const saved = id
        ? await updatePurchaseOrder(id, formToPayload(form))
        : await createPurchaseOrder(formToPayload(form))

      if (!isEditing) {
        await uploadParentDocuments(
          { type: "purchase_orders", id: saved.id },
          selectedDocumentFiles(documentFiles),
        )
      }

      navigate(`/orders/${saved.id}`)
    } catch (error_) {
      setError(saveErrorMessage(error_, SAVE_ERROR))
    } finally {
      setIsSaving(false)
    }
  }

  function toggleVehicle(vehicleId: string) {
    setForm((current) => ({
      ...current,
      vehicleIds: current.vehicleIds.includes(vehicleId)
        ? current.vehicleIds.filter((value) => value !== vehicleId)
        : [...current.vehicleIds, vehicleId],
    }))
  }

  function selectAllVehicles() {
    setForm((current) => ({
      ...current,
      vehicleIds: vehicles.map((vehicle) => String(vehicle.id)),
    }))
  }

  function deselectAllVehicles() {
    setForm((current) => ({ ...current, vehicleIds: [] }))
  }

  if (isLoading) {
    return <FormPagePlaceholder sections={2} />
  }

  const backTo = id ? `/orders/${id}` : "/orders"

  return (
    <div className="space-y-6">
      <div
        className={
          "flex flex-col gap-3 sm:flex-row sm:items-start " +
          "sm:justify-between"
        }
      >
        <div>
          <h1 className="text-[22px] leading-tight font-semibold tracking-tight">
            {isEditing ? "Modifier la commande" : "Ajouter une commande"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Fournisseur, date, véhicules concernés et factures.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link to={backTo}>
            <ArrowLeft />
            Retour
          </Link>
        </Button>
      </div>

      {!isAdmin && (
        <div className={DESTRUCTIVE_MESSAGE_CLASS}>
          Seul un administrateur peut créer ou modifier une commande.
        </div>
      )}

      {error && <div className={DESTRUCTIVE_MESSAGE_CLASS}>{error}</div>}

      {suppliers.length === 0 && (
        <div className="rounded-lg border p-4 text-sm text-muted-foreground">
          Aucun fournisseur n’existe encore.{" "}
          <Link className="underline" to="/configuration">
            Ajoutez-en un dans la configuration
          </Link>
          .
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Informations</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              <LabelText label="Date" required />
              <Input
                type="date"
                value={form.orderedAt}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    orderedAt: event.target.value,
                  }))
                }
                required
              />
            </label>
            <CustomSelect
              label="Fournisseur"
              value={form.supplierId}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  supplierId: event.target.value,
                }))
              }
              required
              options={suppliers.map((supplier) => ({
                value: String(supplier.id),
                label: supplier.name,
              }))}
              placeholder="Sélectionner"
            />
            <label className="grid gap-1.5 text-sm font-medium md:col-span-2">
              <span>Numéro de commande</span>
              <Input
                value={form.reference}
                maxLength={100}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    reference: event.target.value,
                  }))
                }
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium md:col-span-2">
              <span>Notes</span>
              <Textarea
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
              />
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Véhicules concernés (optionnel)</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving || vehicles.length === 0}
                onClick={selectAllVehicles}
              >
                Tout sélectionner
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving || form.vehicleIds.length === 0}
                onClick={deselectAllVehicles}
              >
                Tout désélectionner
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid gap-2 md:grid-cols-2">
            {vehicles.map((vehicle) => {
              const value = String(vehicle.id)
              const selected = form.vehicleIds.includes(value)

              return (
                <button
                  key={vehicle.id}
                  type="button"
                  aria-pressed={selected}
                  disabled={isSaving}
                  onClick={() => toggleVehicle(value)}
                  className={cn(
                    "flex min-h-12 items-center justify-between gap-3",
                    "rounded-lg border px-3 py-3 text-left text-sm",
                    "transition-colors hover:border-primary/40",
                    "focus-visible:outline-none focus-visible:ring-2",
                    "focus-visible:ring-ring/50 disabled:opacity-50",
                    selected
                      ? "border-primary/50 bg-primary/10 hover:bg-primary/15"
                      : "border-border bg-background hover:bg-muted/50",
                  )}
                >
                  <span className="min-w-0">
                    <span className="font-medium">
                      {vehicleDisplayName(vehicle)}
                    </span>
                    <span className="mx-2 text-muted-foreground">·</span>
                    <span className="text-muted-foreground">
                      {vehicle.registration.toUpperCase()}
                    </span>
                  </span>
                  {selected && (
                    <Check className="size-4 shrink-0 text-primary" />
                  )}
                </button>
              )
            })}
          </CardContent>
        </Card>

        {!isEditing && (
          <FormDocumentsField
            canEdit
            documentFiles={documentFiles}
            isSaving={isSaving}
            setDocumentFiles={setDocumentFiles}
          />
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" asChild>
            <Link to={backTo}>Annuler</Link>
          </Button>
          <Button type="submit" disabled={isSaving || !isAdmin}>
            <Save />
            {isSaving ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      </form>
    </div>
  )
}

function orderToForm(order: PurchaseOrder): OrderForm {
  return {
    orderedAt: dateInputValue(order.orderedAt),
    supplierId: String(order.supplier.id),
    reference: order.reference ?? "",
    notes: order.notes ?? "",
    vehicleIds: order.vehicles.map((vehicle) => String(vehicle.id)),
  }
}

function formToPayload(form: OrderForm): PurchaseOrderPayload {
  return {
    orderedAt: form.orderedAt,
    supplier: `/api/suppliers/${form.supplierId}`,
    reference: form.reference.trim() || null,
    notes: form.notes || null,
    vehicles: form.vehicleIds.map((id) => `/api/vehicles/${id}`),
  }
}
