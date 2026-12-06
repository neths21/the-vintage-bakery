export type Role = 'owner' | 'store' | 'kitchen' | 'sales' | 'viewer'
export interface User { id: string; name: string; role: Role; active: boolean }

export type Unit = 'kg' | 'g' | 'l' | 'ml' | 'pcs'
export type CategoryScope = 'ingredient' | 'product' | 'equipment'
/** code is the short prefix for item codes in this category, e.g. TUB or COK. */
export interface Category { id: string; name: string; description: string; code: string; scope: CategoryScope }
export interface Supplier {
  id: string; name: string; contact: string; phone: string; email: string; city: string
}
export interface Ingredient {
  id: string; sku: string; name: string; categoryId: string; supplierId: string
  unit: Unit; onHand: number; reorderLevel: number; reorderQty: number
  costPerUnit: number; storage: 'ambient' | 'chilled' | 'frozen'; shelfLifeDays: number
  imageUrl?: string
}
export interface Batch {
  id: string; ingredientId: string; lotNo: string; qty: number
  receivedAt: string; expiresAt: string
}
export type MovementType = 'purchase' | 'production' | 'adjustment' | 'wastage'
export interface StockMovement {
  id: string; ingredientId: string; type: MovementType
  qty: number // signed: + in, - out
  unitCost: number; note: string; at: string; by: string
}
export type POStatus = 'draft' | 'approved' | 'received' | 'cancelled'
export interface POItem { ingredientId: string; qty: number; unitCost: number }
export interface PurchaseOrder {
  id: string; number: string; supplierId: string; status: POStatus
  items: POItem[]; createdAt: string; expectedAt: string; receivedAt?: string
}
export interface FinishedProduct {
  id: string; sku: string; categoryId: string; name: string; tagline: string; unitsInStock: number
  bestBefore: string; wholesalePrice: number; imageUrl?: string
}
export type AlertKind = 'low_stock' | 'expiring' | 'expired' | 'out_of_stock'
export interface Alert {
  id: string; kind: AlertKind; ingredientId: string; message: string; read: boolean
}
export interface RecipeLine { ingredientId: string; qty: number }
/** One recipe per finished product. Quantities are for one batch, in each ingredient's own unit. */
export interface Recipe {
  id: string; productId: string; yieldUnits: number; method: string; lines: RecipeLine[]
}
export type RunStatus = 'planned' | 'completed' | 'cancelled'
export interface ProductionRun {
  id: string; number: string; productId: string; batches: number; units: number
  status: RunStatus; plannedFor: string; completedAt?: string; completedBy?: string
  /** Ingredient cost booked when the run completed. */
  totalCost?: number
}
export interface Customer {
  id: string; name: string; contact: string; phone: string; email: string; city: string; creditDays: number
}
export type OrderStatus = 'draft' | 'confirmed' | 'delivered' | 'cancelled'
export interface OrderItem { productId: string; qty: number; unitPrice: number }
export interface SalesOrder {
  id: string; number: string; customerId: string; status: OrderStatus
  items: OrderItem[]; createdAt: string; deliverBy: string; deliveredAt?: string
}

export type EquipmentStatus = 'running' | 'maintenance' | 'out_of_service'
/** A machine on the bakery floor. code is assigned on create, like MCH-001. */
export interface Equipment {
  id: string; code: string; name: string; categoryId: string; location: string; status: EquipmentStatus
  supplierId: string; purchasedAt: string; purchaseCost: number
  serviceEveryDays: number; lastServiceAt: string; imageUrl?: string
}
export type MaintenanceKind = 'service' | 'repair' | 'inspection'
export interface MaintenanceLog {
  id: string; equipmentId: string; kind: MaintenanceKind; at: string; cost: number; note: string; by: string
}
