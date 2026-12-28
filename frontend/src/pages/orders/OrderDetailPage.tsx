import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Pencil, Trash2 } from "lucide-react"

import { deletePurchaseOrder, getPurchaseOrder } from "@/api/purchase-orders"
import { DocumentsPanel } from "@/components/documents-panel"
import { DetailPagePlaceholder } from "@/components/loading-placeholders"
import { ReadOnlyBadge } from "@/components/list-page-primitives"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { formatDate } from "@/lib/intervention-utils"
import { vehicleDisplayName } from "@/lib/part-utils"
import { useAuthStore } from "@/stores/auth-store"
import type { PurchaseOrder } from "@/types/purchase-order"

const DESTRUCTIVE_MESSAGE_CLASS =
  "rounded-lg border border-destructive/30 bg-destructive-soft p-4 " +
  "text-sm text-destructive"

export default function OrderDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isAdmin = useAuthStore(
    (state) => state.user?.roles.includes("ROLE_ADMIN") ?? false,
  )
  const [order, setOrder] = useState<PurchaseOrder | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false

    async function load() {
      if (!id) return

      try {
        const data = await getPurchaseOrder(id)
        if (!ignore) setOrder(data)
      } catch {
        if (!ignore) setError("Impossible de charger cette commande.")
      } finally {
        if (!ignore) setIsLoading(false)
      }
    }

    void load()

    return () => {
      ignore = true
    }
  }, [id])

  async function confirmDelete() {
    if (!order) return

    setIsDeleting(true)
    setDeleteError(null)

    try {
      await deletePurchaseOrder(order.id)
      navigate("/orders")
    } catch {
      setDeleteError("Impossible de supprimer cette commande.")
    } finally {
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return <DetailPagePlaceholder />
  }

  if (error || !order) {
    return (
      <div className={DESTRUCTIVE_MESSAGE_CLASS}>
        {error ?? "Commande introuvable."}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={isDeleteOpen}
        title="Supprimer la commande ?"
        description={
          `La commande du ${formatDate(order.orderedAt)} (${order.supplier.name}) ` +
          "sera masquée de la plateforme, ses factures sont conservées."
        }
        error={deleteError}
        confirmLabel="Supprimer"
        isLoading={isDeleting}
        onOpenChange={(open) => !isDeleting && setIsDeleteOpen(open)}
        onConfirm={confirmDelete}
      />

      <div
        className={
          "flex flex-col gap-4 lg:flex-row lg:items-start " +
          "lg:justify-between"
        }
      >
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Commande</div>
          <h1 className="text-[22px] leading-tight font-semibold tracking-tight">
            {order.supplier.name} · {formatDate(order.orderedAt)}
          </h1>
          {!isAdmin && <ReadOnlyBadge />}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" asChild>
            <Link to="/orders">
              <ArrowLeft />
              Retour
            </Link>
          </Button>
          {isAdmin && (
            <Button asChild>
              <Link to={`/orders/${order.id}/edit`}>
                <Pencil />
                Modifier
              </Link>
            </Button>
          )}
          {isAdmin && (
            <Button
              variant="destructive"
              onClick={() => setIsDeleteOpen(true)}
            >
              <Trash2 />
              Supprimer
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Informations</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <Metric label="Date" value={formatDate(order.orderedAt)} />
            <Metric label="Fournisseur" value={order.supplier.name} />
            <Metric
              label="Numéro de commande"
              value={order.reference || "Non renseigné"}
            />
            <Metric label="Créée le" value={formatDate(order.createdAt)} />
            <div className="md:col-span-2">
              <Metric
                label="Notes"
                value={order.notes || "Aucune note renseignée."}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Véhicules concernés</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {order.vehicles.length > 0 ? (
              order.vehicles.map((vehicle) => (
                <Link
                  key={vehicle.id}
                  to={`/vehicles/${vehicle.id}`}
                  className="block rounded-lg border p-3 hover:bg-muted/50"
                >
                  <div className="font-medium">
                    {vehicleDisplayName(vehicle)}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {vehicle.registration?.toUpperCase() ||
                      "Immatriculation non renseignée"}
                  </div>
                </Link>
              ))
            ) : (
              <div className="text-sm text-muted-foreground">
                Aucun véhicule rattaché.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <DocumentsPanel
        parent={{ type: "purchase_orders", id: order.id }}
        canManage={isAdmin}
        canDelete={isAdmin}
        emptyLabel="Aucune facture pour cette commande."
      />
    </div>
  )
}

function Metric({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-medium">{value}</div>
    </div>
  )
}
