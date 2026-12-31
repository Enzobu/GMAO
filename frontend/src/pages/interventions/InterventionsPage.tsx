import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { Pencil, Play, Plus, CheckCircle2 } from "lucide-react"

import { emptyCollectionPage } from "@/api/api-collection"
import { getInterventionsPage } from "@/api/interventions"
import { getVehicle } from "@/api/vehicles"
import { ListPagePlaceholder } from "@/components/loading-placeholders"
import { Button } from "@/components/ui/button"
import { CustomSelect } from "@/components/ui/custom-select"
import {
  itemsPerPageSize,
  type ItemsPerPageValue,
} from "@/components/list-page-pagination"
import { ListPaginationControls } from "@/components/list-pagination-controls"
import { useLocalStorageState } from "@/hooks/use-local-storage-state"
import { useAuthStore } from "@/stores/auth-store"
import type { Intervention } from "@/types/intervention"
import type { Vehicle } from "@/types/vehicle"
import {
  INTERVENTION_STATUSES,
  vehicleDisplayName,
} from "@/lib/intervention-utils"
import {
  EmptyCard,
  ErrorMessage,
  InterventionCard,
  InterventionHeader,
} from "./components"
import type { QuickAction } from "./QuickActionDialog"
import { useQuickAction } from "./use-quick-action"

export default function InterventionsPage({
  vehicleScoped = false,
}: Readonly<{ vehicleScoped?: boolean }>) {
  const { vehicleId } = useParams()
  const user = useAuthStore((state) => state.user)
  const isAdmin = user?.roles.includes("ROLE_ADMIN") ?? false
  const [vehicle, setVehicle] = useState<Vehicle | null>(null)
  const [interventions, setInterventions] = useState<Intervention[]>([])
  const [interventionsPage, setInterventionsPage] = useState(
    emptyCollectionPage<Intervention>(12),
  )
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("")
  const [itemsPerPage, setItemsPerPage] =
    useLocalStorageState<ItemsPerPageValue>(
      "interventions.itemsPerPage",
      "12",
    )
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const { interventionData, vehicleData } = await loadPageData(
          vehicleScoped,
          vehicleId,
          {
            page,
            itemsPerPage: itemsPerPageSize(itemsPerPage),
            search: query,
            status,
          },
        )

        if (ignore) return

        setVehicle(vehicleData)
        setInterventions(interventionData.items)
        setInterventionsPage(interventionData)
      } catch {
        if (!ignore) setError("Impossible de charger les interventions.")
      } finally {
        if (!ignore) setIsLoading(false)
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [itemsPerPage, page, query, status, vehicleId, vehicleScoped])

  const canEditVehicle = isAdmin || vehicle?.user.id === user?.id

  async function reload() {
    const { interventionData, vehicleData } = await loadPageData(
      vehicleScoped,
      vehicleId,
      {
        page,
        itemsPerPage: itemsPerPageSize(itemsPerPage),
        search: query,
        status,
      },
    )

    setVehicle(vehicleData)
    setInterventions(interventionData.items)
    setInterventionsPage(interventionData)
  }

  const quickAction = useQuickAction({
    isAdmin,
    onUpdated: reload,
    onError: setError,
  })

  if (isLoading) {
    return <ListPagePlaceholder filters={2} items={5} />
  }

  if (error) {
    return <ErrorMessage>{error}</ErrorMessage>
  }

  return (
    <div className="space-y-6">
      {quickAction.dialogs}

      <InterventionHeader
        title={vehicleScoped ? "Interventions du véhicule" : "Interventions"}
        description={vehicleScoped && vehicle
          ? vehicleDisplayName(vehicle)
          : "Liste globale en lecture seule."}
        backTo={vehicleScoped && vehicle
          ? `/vehicles/${vehicle.id}`
          : undefined}
        backLabel="Retour au véhicule"
        actions={vehicleScoped && canEditVehicle && vehicle
          ? (
            <Button asChild>
              <Link to={`/vehicles/${vehicle.id}/interventions/new`}>
                <Plus />
                Ajouter
              </Link>
            </Button>
          )
          : undefined}
      />

      <div
        className={
          "grid gap-3 rounded-xl border bg-card p-4 "
            + "md:grid-cols-[1fr_14rem]"
        }
      >
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(1)
          }}
          className="h-10 rounded-lg border bg-background px-3 text-sm"
          placeholder="Rechercher une intervention..."
        />
        <CustomSelect
          label="Statut"
          value={status}
          options={INTERVENTION_STATUSES}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          placeholder="Tous"
        />
      </div>

      <ListPaginationControls
        itemLabel="intervention(s)"
        pagination={interventionsPage}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={(value) => {
          setItemsPerPage(value)
          setPage(1)
        }}
        onPageChange={setPage}
      />

      {interventions.length === 0 ? (
        <EmptyCard>Aucune intervention trouvée.</EmptyCard>
      ) : (
        <div className="space-y-3">
          {interventions.map((intervention) => {
            const detailPath = vehicleScoped
              ? `/vehicles/${vehicleId}/interventions/${intervention.id}`
              : `/interventions/${intervention.id}`
            return (
              <InterventionCard
                key={intervention.id}
                intervention={intervention}
                to={detailPath}
                readOnly={!isAdmin && (!vehicleScoped || !canEditVehicle)}
                actions={vehicleScoped && canEditVehicle
                  ? (
                    <InterventionActions
                      intervention={intervention}
                      vehicleId={vehicleId}
                      onQuickAction={quickAction.open}
                    />
                  )
                  : undefined}
              />
            )
          })}
        </div>
      )}

      <ListPaginationControls
        itemLabel="intervention(s)"
        pagination={interventionsPage}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={(value) => {
          setItemsPerPage(value)
          setPage(1)
        }}
        onPageChange={setPage}
      />
    </div>
  )
}

function InterventionActions({
  intervention,
  vehicleId,
  onQuickAction,
}: Readonly<{
  intervention: Intervention
  vehicleId?: string
  onQuickAction: (action: QuickAction) => void
}>) {
  return (
    <>
      {intervention.status === "todo" && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onQuickAction({ type: "start", intervention })}
        >
          <Play />
          Démarrer
        </Button>
      )}
      {intervention.status === "in_progress" && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onQuickAction({ type: "finish", intervention })}
        >
          <CheckCircle2 />
          Terminer
        </Button>
      )}
      <Button variant="outline" size="sm" asChild>
        <Link
          to={`/vehicles/${vehicleId}/interventions/${intervention.id}/edit`}
        >
          <Pencil />
          Modifier
        </Link>
      </Button>
    </>
  )
}

async function loadPageData(
  vehicleScoped: boolean,
  vehicleId: string | undefined,
  params: Readonly<{
    page: number
    itemsPerPage: number
    search: string
    status: string
  }>,
) {
  const [interventionData, vehicleData] = await Promise.all([
    getInterventionsPage({
      ...params,
      vehicleId: vehicleScoped ? vehicleId : undefined,
    }),
    vehicleScoped && vehicleId ? getVehicle(vehicleId) : Promise.resolve(null),
  ])

  return { interventionData, vehicleData }
}
