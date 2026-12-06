import type {
  Alert, Batch, Category, FinishedProduct, Ingredient, MovementType, POItem, POStatus,
  PurchaseOrder, StockMovement, Supplier, User,
} from '../types'

/** Contract every backend (mock or real REST) must implement. */
export interface ApiClient {
  listIngredients(): Promise<Ingredient[]>
  saveIngredient(i: Omit<Ingredient, 'id'> & { id?: string }): Promise<Ingredient>
  listBatches(): Promise<Batch[]>
  listCategories(): Promise<Category[]>
  saveCategory(c: Omit<Category, 'id'> & { id?: string }): Promise<Category>
  listSuppliers(): Promise<Supplier[]>
  saveSupplier(s: Omit<Supplier, 'id'> & { id?: string }): Promise<Supplier>
  listMovements(): Promise<StockMovement[]>
  recordMovement(m: { ingredientId: string; type: MovementType; qty: number; note: string; by: string }): Promise<StockMovement>
  listPurchaseOrders(): Promise<PurchaseOrder[]>
  createPurchaseOrder(p: { supplierId: string; expectedAt: string; items: POItem[] }): Promise<PurchaseOrder>
  setPurchaseOrderStatus(id: string, status: Exclude<POStatus, 'received'>): Promise<PurchaseOrder>
  receivePurchaseOrder(id: string, by: string): Promise<PurchaseOrder>
  listFinishedProducts(): Promise<FinishedProduct[]>
  listAlerts(): Promise<Alert[]>
  markAlertRead(id: string): Promise<void>
  listUsers(): Promise<User[]>
  resetDemoData(): Promise<void>
}
