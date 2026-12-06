export type Role = 'owner' | 'store' | 'kitchen' | 'sales' | 'viewer'
export interface User { id: string; name: string; role: Role }

export type Unit = 'kg' | 'g' | 'l' | 'ml' | 'pcs'
export interface Category { id: string; name: string; description: string }
export interface Supplier {
  id: string; name: string; contact: string; phone: string; email: string; city: string
}
export interface Ingredient {
  id: string; sku: string; name: string; categoryId: string; supplierId: string
  unit: Unit; onHand: number; reorderLevel: number; reorderQty: number
  costPerUnit: number; storage: 'ambient' | 'chilled' | 'frozen'; shelfLifeDays: number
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
  id: string; sku: string; name: string; tagline: string; unitsInStock: number
  bestBefore: string; wholesalePrice: number
}
export type AlertKind = 'low_stock' | 'expiring' | 'out_of_stock'
export interface Alert {
  id: string; kind: AlertKind; ingredientId: string; message: string; read: boolean
}
