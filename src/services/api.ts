import type {
  Alert, Batch, Category, Customer, FinishedProduct, Ingredient, MovementType, OrderItem, POItem, POStatus,
  ProductionRun, PurchaseOrder, Recipe, SalesOrder, StockMovement, Supplier, User,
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
  /** A purchase (stock received) also books a batch. Lot number and expiry are optional; expiry defaults from shelf life. */
  recordMovement(m: { ingredientId: string; type: MovementType; qty: number; note: string; by: string; lotNo?: string; expiresAt?: string }): Promise<StockMovement>
  listPurchaseOrders(): Promise<PurchaseOrder[]>
  createPurchaseOrder(p: { supplierId: string; expectedAt: string; items: POItem[] }): Promise<PurchaseOrder>
  setPurchaseOrderStatus(id: string, status: Exclude<POStatus, 'received'>): Promise<PurchaseOrder>
  receivePurchaseOrder(id: string, by: string): Promise<PurchaseOrder>
  listFinishedProducts(): Promise<FinishedProduct[]>
  listRecipes(): Promise<Recipe[]>
  saveRecipe(r: Omit<Recipe, 'id'> & { id?: string }): Promise<Recipe>
  listProductionRuns(): Promise<ProductionRun[]>
  createProductionRun(r: { productId: string; batches: number; plannedFor: string }): Promise<ProductionRun>
  /** Consumes ingredients FEFO via stock movements and adds the cups to finished goods. Fails without changes if any ingredient is short. */
  completeProductionRun(id: string, by: string): Promise<ProductionRun>
  cancelProductionRun(id: string): Promise<ProductionRun>
  listCustomers(): Promise<Customer[]>
  saveCustomer(c: Omit<Customer, 'id'> & { id?: string }): Promise<Customer>
  listOrders(): Promise<SalesOrder[]>
  createOrder(o: { customerId: string; deliverBy: string; items: OrderItem[] }): Promise<SalesOrder>
  setOrderStatus(id: string, status: 'confirmed' | 'cancelled'): Promise<SalesOrder>
  /** Ships a confirmed order and takes the cups out of finished goods. Fails without changes if any product is short. */
  deliverOrder(id: string): Promise<SalesOrder>
  listAlerts(): Promise<Alert[]>
  markAlertRead(id: string): Promise<void>
  listUsers(): Promise<User[]>
  resetDemoData(): Promise<void>
}
