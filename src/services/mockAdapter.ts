import { addDays, formatISO } from 'date-fns'
import * as seed from '../mocks/seed'
import type {
  Batch, Category, Customer, Equipment, FinishedProduct, Ingredient, MaintenanceLog, ProductionRun, PurchaseOrder, Recipe, SalesOrder, StockMovement, Supplier, User,
} from '../types'
import type { ApiClient } from './api'
import { batchCost, shortages, scaleByBatches } from './recipes'
import { productShortfalls } from './orders'
import { hasActiveOwner } from './staff'
import { deleteInfo, type DeletionData } from './deletion'
import { categoryProblems, categoryUsage, deriveCode } from './categories'
import { consumeFefo, deriveAlerts, nextCode, signedQty, usableQty, withUsableStock } from './stock'

interface Db {
  ingredients: Ingredient[]; batches: Batch[]; categories: Category[]; suppliers: Supplier[]
  movements: StockMovement[]; purchaseOrders: PurchaseOrder[]; finished: FinishedProduct[]
  recipes: Recipe[]; productionRuns: ProductionRun[]; customers: Customer[]; salesOrders: SalesOrder[]; users: User[]; readAlerts: string[]
  equipment: Equipment[]; maintenance: MaintenanceLog[]
}
const KEY = 'vb-erp-db-v9'
const fresh = (): Db => structuredClone({
  ingredients: seed.ingredients, batches: seed.batches, categories: seed.categories,
  suppliers: seed.suppliers, movements: seed.movements, purchaseOrders: seed.purchaseOrders,
  finished: seed.finishedProducts, recipes: seed.recipes, productionRuns: seed.productionRuns, customers: seed.customers, salesOrders: seed.salesOrders, users: seed.users, readAlerts: [] as string[],
  equipment: seed.equipment, maintenance: seed.maintenanceLogs,
})
const load = (): Db => {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as Db } catch { /* fall through */ }
  return fresh()
}
let db = load()
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* ignore quota */ } }
const deletionData = (): DeletionData => db
const latency =<T>(v: T) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), 120))
const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
const today = () => formatISO(new Date(), { representation: 'date' })

function upsert<T extends { id: string }>(list: T[], item: Omit<T, 'id'> & { id?: string }, prefix: string): T {
  if (item.id) {
    const i = list.findIndex((x) => x.id === item.id)
    if (i < 0) throw new Error('Not found')
    list[i] = { ...list[i], ...item } as T
    return list[i]
  }
  const created = { ...item, id: uid(prefix) } as T
  list.push(created)
  return created
}

/** Next document number: one above the highest existing one, so numbers never repeat. */
const nextNumber = (existing: string[], base: number) =>
  Math.max(base, ...existing.map((n) => Number(n.replace(/\D/g, '')) || 0)) + 1

function applyMovement(ingredientId: string, type: StockMovement['type'], qty: number, note: string, by: string, unitCost?: number): StockMovement {
  const ing = db.ingredients.find((i) => i.id === ingredientId)
  if (!ing) throw new Error('Ingredient not found')
  const signed = signedQty(type, qty)
  if (signed === 0) throw new Error('Quantity must be non-zero')
  if (ing.onHand + signed < 0) throw new Error(`Only ${ing.onHand} ${ing.unit} on hand`)
  // Production must not use expired lots. Wastage and adjustments may, so expired stock can be written off.
  const skipExpired = type === 'production'
  if (skipExpired) {
    const usable = usableQty(db.batches, ingredientId)
    if (-signed > usable) throw new Error(`Only ${usable} ${ing.unit} usable for ${ing.name}, the rest has expired`)
  }
  ing.onHand = Math.round((ing.onHand + signed) * 1000) / 1000
  if (signed < 0) db.batches = consumeFefo(db.batches, ingredientId, -signed, { skipExpired })
  const m: StockMovement = { id: uid('m'), ingredientId, type, qty: signed, unitCost: unitCost ?? ing.costPerUnit, note, at: today(), by }
  db.movements.unshift(m)
  return m
}

/** Books stock in as a purchase movement plus a lot that FEFO can consume later. */
function receiveStock(ing: Ingredient, qty: number, note: string, by: string, lot: { lotNo?: string; expiresAt?: string; unitCost?: number } = {}) {
  const m = applyMovement(ing.id, 'purchase', qty, note, by, lot.unitCost)
  db.batches.push({
    id: uid('b'), ingredientId: ing.id, lotNo: lot.lotNo?.trim() || `LOT-${Date.now().toString(36).slice(-5).toUpperCase()}`,
    qty: Math.abs(qty), receivedAt: today(), expiresAt: lot.expiresAt || formatISO(addDays(new Date(), ing.shelfLifeDays), { representation: 'date' }),
  })
  return m
}

export const mockApi: ApiClient = {
  listIngredients: () => latency(db.ingredients),
  saveIngredient: async (i) => {
    // Stock on hand is never written here: opening stock goes through the ledger, edits leave it alone.
    const { onHand, ...fields } = i
    if (!fields.name.trim()) throw new Error('Name is required')
    const cat = db.categories.find((c) => c.id === fields.categoryId)
    if (!cat || cat.scope !== 'ingredient') throw new Error('Choose an ingredient category')
    if (!db.suppliers.some((s) => s.id === fields.supplierId)) throw new Error('Choose a supplier')
    // Item codes are assigned here, never typed: a new item takes the next number in its category (DRY-003), edits keep theirs.
    fields.sku = i.id ? db.ingredients.find((x) => x.id === i.id)?.sku ?? fields.sku : nextCode(cat.code, db.ingredients.map((x) => x.sku))
    if (!(fields.costPerUnit >= 0) || !(fields.reorderLevel >= 0) || !(fields.shelfLifeDays > 0)) throw new Error('Cost and reorder level cannot be negative, and shelf life must be above zero')
    if (i.id) { const r = upsert(db.ingredients, fields as Omit<Ingredient, 'id'> & { id: string }, 'i'); persist(); return latency(r) }
    const created = upsert(db.ingredients, { ...fields, onHand: 0 } as Omit<Ingredient, 'id'>, 'i')
    if (onHand > 0) receiveStock(created, onHand, 'Opening stock', 'System')
    persist(); return latency(created)
  },
  listBatches: () => latency(db.batches),
  listCategories: () => latency(db.categories),
  saveCategory: async (c) => {
    // Machine types do not need a typed code: machines are always MCH-###, so the type code is made from the name.
    const code = c.scope === 'equipment' && !c.code?.trim() ? deriveCode(c.name ?? '', db.categories.filter((x) => x.id !== c.id).map((x) => x.code)) : (c.code ?? '').trim().toUpperCase()
    if (!c.name?.trim()) throw new Error('Name is required')
    if (!/^[A-Z]{2,4}$/.test(code)) throw new Error('Code must be 2 to 4 letters, for example COK')
    const next = { ...c, code, name: c.name.trim() }
    const problems = categoryProblems({ id: c.id ?? '', name: next.name, code, scope: c.scope }, db.categories, c.id ? categoryUsage(c.id, { ingredients: db.ingredients, finished: db.finished, equipment: db.equipment }) : 0)
    if (problems.length) throw new Error(problems[0])
    const r = upsert(db.categories, next, 'c'); persist(); return latency(r)
  },
  listSuppliers: () => latency(db.suppliers),
  saveSupplier: async (s) => { const r = upsert(db.suppliers, s, 's'); persist(); return latency(r) },
  listMovements: () => latency(db.movements),
  recordMovement: async ({ ingredientId, type, qty, note, by, lotNo, expiresAt }) => {
    const ing = db.ingredients.find((i) => i.id === ingredientId)
    if (!ing) throw new Error('Ingredient not found')
    const m = type === 'purchase' ? receiveStock(ing, qty, note, by, { lotNo, expiresAt }) : applyMovement(ingredientId, type, qty, note, by)
    persist(); return latency(m)
  },
  listPurchaseOrders: () => latency(db.purchaseOrders),
  createPurchaseOrder: async ({ supplierId, expectedAt, items }) => {
    if (!items.length) throw new Error('Add at least one line item')
    if (!db.suppliers.some((s) => s.id === supplierId)) throw new Error('Supplier not found')
    if (items.some((it) => !db.ingredients.some((g) => g.id === it.ingredientId) || !(it.qty > 0) || !(it.unitCost >= 0))) throw new Error('Every line needs an item, a quantity above zero and a cost')
    const n = nextNumber(db.purchaseOrders.map((p) => p.number), 1000)
    const po: PurchaseOrder = { id: uid('p'), number: `PO-${n}`, supplierId, status: 'draft', items, createdAt: today(), expectedAt }
    db.purchaseOrders.push(po); persist(); return latency(po)
  },
  setPurchaseOrderStatus: async (id, status) => {
    const po = db.purchaseOrders.find((p) => p.id === id)
    if (!po) throw new Error('PO not found')
    if (status === 'approved' && po.status !== 'draft') throw new Error('Only draft orders can be approved')
    if (status === 'cancelled' && po.status !== 'draft' && po.status !== 'approved') throw new Error('This order is closed')
    po.status = status; persist(); return latency(po)
  },
  receivePurchaseOrder: async (id, by) => {
    const po = db.purchaseOrders.find((p) => p.id === id)
    if (!po) throw new Error('PO not found')
    if (po.status !== 'approved') throw new Error('Only approved orders can be received')
    for (const it of po.items) {
      const ing = db.ingredients.find((i) => i.id === it.ingredientId)!
      receiveStock(ing, it.qty, `${po.number} received`, by, { lotNo: `LOT-${po.number.slice(3)}-${ing.sku.slice(-3)}`, unitCost: it.unitCost })
    }
    po.status = 'received'; po.receivedAt = today(); persist(); return latency(po)
  },
  listFinishedProducts: () => latency(db.finished),
  listRecipes: () => latency(db.recipes),
  saveRecipe: async (r) => {
    if (!db.finished.some((f) => f.id === r.productId)) throw new Error('Product not found')
    if (db.recipes.some((x) => x.productId === r.productId && x.id !== r.id)) throw new Error('This product already has a recipe')
    if (!(r.yieldUnits > 0)) throw new Error('Yield must be greater than zero')
    if (!r.lines.length) throw new Error('Add at least one ingredient')
    if (r.lines.some((l) => !db.ingredients.some((i) => i.id === l.ingredientId) || !(l.qty > 0))) throw new Error('Every line needs an ingredient and a quantity above zero')
    if (new Set(r.lines.map((l) => l.ingredientId)).size !== r.lines.length) throw new Error('Each ingredient can appear only once')
    const saved = upsert(db.recipes, r, 'r')
    // Planned runs follow the recipe, so a yield change must not leave them with stale cup counts.
    for (const run of db.productionRuns) if (run.status === 'planned' && run.productId === saved.productId) run.units = saved.yieldUnits * run.batches
    persist(); return latency(saved)
  },
  listProductionRuns: () => latency(db.productionRuns),
  createProductionRun: async ({ productId, batches, plannedFor }) => {
    const recipe = db.recipes.find((r) => r.productId === productId)
    if (!recipe) throw new Error('This product has no recipe yet')
    if (!Number.isInteger(batches) || batches < 1) throw new Error('Batches must be a whole number above zero')
    const run: ProductionRun = {
      id: uid('pr'), number: `PRD-${nextNumber(db.productionRuns.map((r) => r.number), 2000)}`, productId, batches,
      units: recipe.yieldUnits * batches, status: 'planned', plannedFor,
    }
    db.productionRuns.push(run); persist(); return latency(run)
  },
  completeProductionRun: async (id, by) => {
    const run = db.productionRuns.find((r) => r.id === id)
    if (!run) throw new Error('Run not found')
    if (run.status !== 'planned') throw new Error('Only planned runs can be completed')
    const recipe = db.recipes.find((r) => r.productId === run.productId)
    const product = db.finished.find((f) => f.id === run.productId)
    if (!recipe || !product) throw new Error('Recipe or product missing')
    const need = scaleByBatches(recipe.lines, run.batches)
    const short = shortages(need, withUsableStock(db.ingredients, db.batches))
    if (short.length) throw new Error(`Not enough stock: ${short.map((s) => `${s.name} (short ${s.short} ${s.unit})`).join(', ')}`)
    const cost = batchCost(need, db.ingredients)
    for (const l of need) applyMovement(l.ingredientId, 'production', l.qty, `${run.number} production`, by)
    product.unitsInStock += run.units
    Object.assign(run, { status: 'completed', completedAt: today(), completedBy: by, totalCost: Math.round(cost) })
    persist(); return latency(run)
  },
  cancelProductionRun: async (id) => {
    const run = db.productionRuns.find((r) => r.id === id)
    if (!run) throw new Error('Run not found')
    if (run.status !== 'planned') throw new Error('Only planned runs can be cancelled')
    run.status = 'cancelled'; persist(); return latency(run)
  },
  listCustomers: () => latency(db.customers),
  saveCustomer: async (c) => {
    if (!c.name.trim()) throw new Error('Name is required')
    const r = upsert(db.customers, c, 'cu'); persist(); return latency(r)
  },
  listOrders: () => latency(db.salesOrders),
  createOrder: async ({ customerId, deliverBy, items }) => {
    if (!db.customers.some((c) => c.id === customerId)) throw new Error('Customer not found')
    if (!items.length) throw new Error('Add at least one line item')
    if (items.some((i) => !db.finished.some((f) => f.id === i.productId) || !Number.isInteger(i.qty) || i.qty < 1 || !(i.unitPrice >= 0))) throw new Error('Every line needs a product, a whole quantity above zero and a price')
    const o: SalesOrder = { id: uid('so'), number: `SO-${nextNumber(db.salesOrders.map((o) => o.number), 3000)}`, customerId, status: 'draft', items, createdAt: today(), deliverBy }
    db.salesOrders.push(o); persist(); return latency(o)
  },
  setOrderStatus: async (id, status) => {
    const o = db.salesOrders.find((x) => x.id === id)
    if (!o) throw new Error('Order not found')
    if (o.status === 'delivered' || o.status === 'cancelled') throw new Error('This order is closed')
    if (status === 'confirmed' && o.status !== 'draft') throw new Error('Only draft orders can be confirmed')
    o.status = status; persist(); return latency(o)
  },
  deliverOrder: async (id) => {
    const o = db.salesOrders.find((x) => x.id === id)
    if (!o) throw new Error('Order not found')
    if (o.status !== 'confirmed') throw new Error('Only confirmed orders can be delivered')
    const short = productShortfalls(o.items, db.finished)
    if (short.length) throw new Error(`Not enough finished stock: ${short.map((s) => `${s.name} (short ${s.short})`).join(', ')}`)
    for (const it of o.items) db.finished.find((f) => f.id === it.productId)!.unitsInStock -= it.qty
    o.status = 'delivered'; o.deliveredAt = today(); persist(); return latency(o)
  },
  listAlerts: () => latency(deriveAlerts(db.ingredients, db.batches, db.readAlerts)),
  markAlertRead: async (id) => { if (!db.readAlerts.includes(id)) db.readAlerts.push(id); persist(); return latency(undefined) },
  listUsers: () => latency(db.users),
  saveUser: async (u) => {
    if (!u.name.trim()) throw new Error('Name is required')
    const next = db.users.map((x) => (x.id === u.id ? { ...x, ...u } : x))
    if (!u.id) next.push({ ...u, id: 'pending' })
    if (!hasActiveOwner(next)) throw new Error('At least one active owner is required')
    const r = upsert(db.users, { ...u, name: u.name.trim() }, 'u'); persist(); return latency(r)
  },
  listEquipment: () => latency(db.equipment),
  saveEquipment: async (e) => {
    if (!e.name.trim()) throw new Error('Name is required')
    if (!e.categoryId) throw new Error('Choose a type')
    if (!e.location.trim()) throw new Error('Location is required')
    if (!(e.serviceEveryDays > 0)) throw new Error('Service interval must be above zero days')
    if (!(e.purchaseCost >= 0)) throw new Error('Purchase cost cannot be negative')
    if (!e.lastServiceAt) throw new Error('Enter the last service date')
    const fields = { ...e, name: e.name.trim(), location: e.location.trim() }
    // Codes are assigned here, never typed: new machines get the next MCH code, edits keep theirs.
    const r = e.id
      ? upsert(db.equipment, fields as Omit<Equipment, 'id'> & { id: string }, 'e')
      : upsert(db.equipment, { ...fields, code: nextCode('MCH', db.equipment.map((x) => x.code)) } as Omit<Equipment, 'id'>, 'e')
    persist(); return latency(r)
  },
  listMaintenance: () => latency(db.maintenance),
  logMaintenance: async ({ equipmentId, kind, at, cost, note, by }) => {
    const machine = db.equipment.find((x) => x.id === equipmentId)
    if (!machine) throw new Error('Equipment not found')
    if (!at) throw new Error('Enter the date')
    if (at > today()) throw new Error('The date cannot be in the future')
    if (!(cost >= 0)) throw new Error('Cost cannot be negative')
    if (kind === 'repair' && !note.trim()) throw new Error('Describe the repair')
    const log: MaintenanceLog = { id: uid('m'), equipmentId, kind, at, cost, note: note.trim(), by }
    db.maintenance.push(log)
    if (kind === 'service' && at > machine.lastServiceAt) machine.lastServiceAt = at
    persist(); return latency(log)
  },
  getDeleteInfo: (kind, id) => latency(deleteInfo(deletionData(), kind, id)),
  deleteRecord: async (kind, id) => {
    const info = deleteInfo(deletionData(), kind, id)
    if (!info) throw new Error('Not found')
    if (info.blocker) throw new Error(info.blocker)
    const drop = <T extends { id: string }>(list: T[]) => list.filter((x) => x.id !== id)
    switch (kind) {
      case 'ingredient': db.ingredients = drop(db.ingredients); db.batches = db.batches.filter((b) => b.ingredientId !== id); break
      case 'finished': db.finished = drop(db.finished); break
      case 'purchaseOrder': db.purchaseOrders = drop(db.purchaseOrders); break
      case 'recipe': db.recipes = drop(db.recipes); break
      case 'productionRun': db.productionRuns = drop(db.productionRuns); break
      case 'equipment': db.equipment = drop(db.equipment); db.maintenance = db.maintenance.filter((m) => m.equipmentId !== id); break
      case 'order': db.salesOrders = drop(db.salesOrders); break
      case 'customer': db.customers = drop(db.customers); break
      case 'supplier': db.suppliers = drop(db.suppliers); break
      case 'category': db.categories = drop(db.categories); break
      case 'staff': db.users = drop(db.users); break
    }
    persist(); return latency(undefined)
  },
  resetDemoData: async () => { db = fresh(); persist(); return latency(undefined) },
}
