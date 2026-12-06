import type {
  Alert, Batch, Category, Customer, Equipment, FinishedProduct, Ingredient, MaintenanceKind, MaintenanceLog, MovementType, OrderItem, POItem, POStatus,
  ProductionRun, PurchaseOrder, Recipe, SalesOrder, StockMovement, Supplier, User,
} from '../types'
import type { DeletableKind, DeleteInfo } from './deletion'

/** Contract every backend (mock or real REST) must implement. */
export interface ApiClient {
  listIngredients(): Promise<Ingredient[]>
  /** On create, onHand is booked as opening stock through the ledger. On edit, onHand is ignored. */
  saveIngredient(i: Omit<Ingredient, 'id'> & { id?: string }): Promise<Ingredient>
  listBatches(): Promise<Batch[]>
  listCategories(): Promise<Category[]>
  /** Codes are unique, names are unique per type, and type and code are locked once items are filed under the category. */
  saveCategory(c: Omit<Category, 'id'> & { id?: string }): Promise<Category>
  listSuppliers(): Promise<Supplier[]>
  saveSupplier(s: Omit<Supplier, 'id'> & { id?: string }): Promise<Supplier>
  listMovements(): Promise<StockMovement[]>
  /** A purchase (stock received) also books a batch. Lot number and expiry are optional; expiry defaults from shelf life. */
  recordMovement(m: { ingredientId: string; type: MovementType; qty: number; note: string; by: string; lotNo?: string; expiresAt?: string }): Promise<StockMovement>
  listPurchaseOrders(): Promise<PurchaseOrder[]>
  createPurchaseOrder(p: { supplierId: string; expectedAt: string; items: POItem[] }): Promise<PurchaseOrder>
  /** draft to approved, or draft/approved to cancelled. Received and cancelled orders are closed. */
  setPurchaseOrderStatus(id: string, status: Extract<POStatus, 'approved' | 'cancelled'>): Promise<PurchaseOrder>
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
  /** Fails if it would leave no active owner. */
  saveUser(u: Omit<User, 'id'> & { id?: string }): Promise<User>
  listEquipment(): Promise<Equipment[]>
  /** The code is assigned on create (MCH-001, ...) and kept on edit. */
  saveEquipment(e: Omit<Equipment, 'id' | 'code'> & { id?: string }): Promise<Equipment>
  listMaintenance(): Promise<MaintenanceLog[]>
  /** A service also moves the machine's last service date forward, which resets its next due date. */
  logMaintenance(m: { equipmentId: string; kind: MaintenanceKind; at: string; cost: number; note: string; by: string }): Promise<MaintenanceLog>
  /** Name, whether the record may be deleted, and what goes with it. Null when it does not exist. */
  getDeleteInfo(kind: DeletableKind, id: string): Promise<DeleteInfo | null>
  /** Fails without changes when getDeleteInfo reports a blocker. */
  deleteRecord(kind: DeletableKind, id: string): Promise<void>
  resetDemoData(): Promise<void>
}
