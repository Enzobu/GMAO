import type { Vehicle } from "@/types/vehicle"

export interface Supplier {
  id: number
  name: string
  isDeleted?: boolean
}

export interface PurchaseOrder {
  id: number
  orderedAt: string
  supplier: Supplier
  reference?: string | null
  notes?: string | null
  vehicles: Vehicle[]
  createdAt?: string | null
  updatedAt?: string | null
}

export interface PurchaseOrderPayload {
  orderedAt: string
  supplier: string
  reference?: string | null
  notes?: string | null
  vehicles?: string[]
}
