import { api } from "@/api/client"
import {
  collectionPage,
  collectionParams,
  COLLECTION_REQUEST_HEADERS,
  type ApiCollection,
  type CollectionParams,
} from "@/api/api-collection"
import type {
  PurchaseOrder,
  PurchaseOrderPayload,
} from "@/types/purchase-order"

export async function getPurchaseOrdersPage(params: CollectionParams) {
  const response = await api.get<ApiCollection<PurchaseOrder>>(
    "/purchase_orders",
    {
      headers: COLLECTION_REQUEST_HEADERS,
      params: collectionParams(params),
    },
  )

  return collectionPage(response.data, params.page, params.itemsPerPage)
}

export async function getPurchaseOrder(id: string | number) {
  const response = await api.get<PurchaseOrder>(`/purchase_orders/${id}`)

  return response.data
}

export async function createPurchaseOrder(payload: PurchaseOrderPayload) {
  const response = await api.post<PurchaseOrder>("/purchase_orders", payload)

  return response.data
}

export async function updatePurchaseOrder(
  id: string | number,
  payload: PurchaseOrderPayload,
) {
  const response = await api.patch<PurchaseOrder>(
    `/purchase_orders/${id}`,
    payload,
    { headers: { "Content-Type": "application/merge-patch+json" } },
  )

  return response.data
}

export async function deletePurchaseOrder(id: string | number) {
  await api.delete(`/purchase_orders/${id}`)
}
