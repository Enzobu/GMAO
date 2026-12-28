import { useEffect, useState } from "react"

import { getSuppliers } from "@/api/configuration"
import { emptyCollectionPage } from "@/api/api-collection"
import { getPurchaseOrdersPage } from "@/api/purchase-orders"
import { FILTER_GRID_CLASS } from "@/components/list-page-classes"
import {
  EmptyListCard,
  ListPageHeader,
  ReadOnlyBadge,
  ResetFiltersButton,
  SearchField,
} from "@/components/list-page-primitives"
import {
  itemsPerPageSize,
  type ItemsPerPageValue,
} from "@/components/list-page-pagination"
import { ListPagePlaceholder } from "@/components/loading-placeholders"
import { PaginatedListSection } from "@/components/paginated-list-section"
import { ResourceCard, ResourceMeta } from "@/components/resource-card"
import { Card, CardContent } from "@/components/ui/card"
import { FilterSelect } from "@/components/ui/filter-select"
import { Input } from "@/components/ui/input"
import { useLocalStorageState } from "@/hooks/use-local-storage-state"
import { formatDate } from "@/lib/intervention-utils"
import { vehicleDisplayName } from "@/lib/part-utils"
import { useAuthStore } from "@/stores/auth-store"
import type { ConfigurationItem } from "@/types/configuration"
import type { PurchaseOrder } from "@/types/purchase-order"

const DESTRUCTIVE_MESSAGE_CLASS =
  "rounded-lg border border-destructive/30 bg-destructive-soft p-4 " +
  "text-sm text-destructive"

export default function OrdersPage() {
  const isAdmin = useAuthStore(
    (state) => state.user?.roles.includes("ROLE_ADMIN") ?? false,
  )
  const [ordersPage, setOrdersPage] = useState(
    emptyCollectionPage<PurchaseOrder>(6),
  )
  const [suppliers, setSuppliers] = useState<ConfigurationItem[]>([])
  const [finishedRequest, setFinishedRequest] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<
    { request: string; message: string } | null
  >(null)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [supplierFilter, setSupplierFilter] = useState("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [itemsPerPage, setItemsPerPage] =
    useLocalStorageState<ItemsPerPageValue>("orders.itemsPerPage", "6")
  const [page, setPage] = useState(1)

  const requestKey = JSON.stringify([
    dateFrom,
    dateTo,
    debouncedSearch,
    itemsPerPage,
    page,
    supplierFilter,
  ])
  const isLoading = finishedRequest !== requestKey
  const error = loadError?.request === requestKey ? loadError.message : null

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const [ordersData, suppliersData] = await Promise.all([
          getPurchaseOrdersPage({
            page,
            itemsPerPage: itemsPerPageSize(itemsPerPage),
            search: debouncedSearch,
            supplier: supplierFilter,
            dateFrom,
            dateTo,
          }),
          getSuppliers(),
        ])

        if (!ignore) {
          setOrdersPage(ordersData)
          setSuppliers(suppliersData)
          setLoadError(null)
        }
      } catch {
        if (!ignore) {
          setLoadError({
            request: requestKey,
            message: "Impossible de charger les commandes.",
          })
        }
      } finally {
        if (!ignore) {
          setFinishedRequest(requestKey)
        }
      }
    }

    void load()

    return () => {
      ignore = true
    }
  }, [dateFrom, dateTo, debouncedSearch, itemsPerPage, page, requestKey, supplierFilter])

  const hasActiveFilters = Boolean(
    search || supplierFilter !== "all" || dateFrom || dateTo,
  )

  function updateFilter<T>(setter: (value: T) => void, value: T) {
    setter(value)
    setPage(1)
  }

  function resetFilters() {
    setSearch("")
    setSupplierFilter("all")
    setDateFrom("")
    setDateTo("")
    setPage(1)
  }

  function renderContent() {
    if (ordersPage.totalItems === 0 && !hasActiveFilters) {
      return <EmptyListCard>Aucune commande enregistrée.</EmptyListCard>
    }

    if (ordersPage.items.length === 0) {
      return (
        <EmptyListCard>
          Aucune commande ne correspond aux critères.
        </EmptyListCard>
      )
    }

    return (
      <PaginatedListSection
        itemLabel="commande(s)"
        pagination={ordersPage}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={(value) => {
          setItemsPerPage(value)
          setPage(1)
        }}
        onPageChange={setPage}
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ordersPage.items.map((order) => (
            <ResourceCard
              key={order.id}
              to={`/orders/${order.id}`}
              ariaLabel={`Voir la commande du ${formatDate(order.orderedAt)}`}
              title={order.supplier.name}
            >
              <ResourceMeta>
                <span>{formatDate(order.orderedAt)}</span>
                {order.reference && <span>N° {order.reference}</span>}
              </ResourceMeta>
              <div className="text-sm text-muted-foreground">
                {order.vehicles.length === 0
                  ? "Aucun véhicule rattaché"
                  : order.vehicles.map(vehicleDisplayName).join(", ")}
              </div>
            </ResourceCard>
          ))}
        </div>
      </PaginatedListSection>
    )
  }

  return (
    <div className="space-y-6">
      <ListPageHeader
        title="Commandes"
        countLabel={`${ordersPage.totalItems} commande(s)`}
        addTo={isAdmin ? "/orders/new" : undefined}
        addLabel="Ajouter une commande"
      />

      {!isAdmin && <ReadOnlyBadge />}

      <Card>
        <CardContent className={FILTER_GRID_CLASS}>
          <SearchField
            id="order-search"
            value={search}
            placeholder="Numéro, fournisseur, véhicule..."
            onChange={(value) => updateFilter(setSearch, value)}
          />
          <FilterSelect
            label="Fournisseur"
            value={supplierFilter}
            onValueChange={(value) => updateFilter(setSupplierFilter, value)}
            options={[
              { value: "all", label: "Tous" },
              ...suppliers.map((supplier) => ({
                value: String(supplier.id),
                label: supplier.name,
              })),
            ]}
          />
          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            <span>Du</span>
            <Input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => updateFilter(setDateFrom, event.target.value)}
            />
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            <span>Au</span>
            <Input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => updateFilter(setDateTo, event.target.value)}
            />
          </label>
          <ResetFiltersButton
            disabled={!hasActiveFilters}
            onReset={resetFilters}
          />
        </CardContent>
      </Card>

      {error && <div className={DESTRUCTIVE_MESSAGE_CLASS}>{error}</div>}
      {isLoading ? <ListPagePlaceholder filters={0} /> : renderContent()}
    </div>
  )
}
