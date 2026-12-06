import { addDays, formatISO } from 'date-fns'
import * as seed from '../mocks/seed'
import type {
  Batch, Category, Customer, FinishedProduct, Ingredient, ProductionRun, PurchaseOrder, Recipe, SalesOrder, StockMovement, Supplier, User,
} from '../types'
import type { ApiClient } from './api'
import { batchCost, shortages, scaleByBatches } from './recipes'
import { productShortfalls } from './orders'
import { consumeFefo, deriveAlerts, signedQty } from './stock'

interface Db {
  ingredients: Ingredient[]; batches: Batch[]; categories: Category[]; suppliers: Supplier[]
  movements: StockMovement[]; purchaseOrders: PurchaseOrder[]; finished: FinishedProduct[]
  recipes: Recipe[]; productionRuns: ProductionRun[]; customers: Customer[]; salesOrders: SalesOrder[]; readAlerts: string[]
}
const KEY = 'vb-erp-db-v5'
const fresh = (): Db => structuredClone({
  ingredients: seed.ingredients, batches: seed.batches, categories: seed.categories,
  suppliers: seed.suppliers, movements: seed.movements, purchaseOrders: seed.purchaseOrders,
  finished: seed.finishedProducts, recipes: seed.recipes, productionRuns: seed.productionRuns, customers: seed.customers, salesOrders: seed.salesOrders, readAlerts: [] as string[],
})
const load = (): Db => {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as Db } catch { /* fall through */ }
  return fresh()
}
let db = load()
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* ignore quota */ } }
const latency = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), 120))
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

export const users: User[] = [
  { id: 'u1', name: 'Asha (Owner)', role: 'owner' },
  { id: 'u2', name: 'Ravi (Store)', role: 'store' },
  { id: 'u3', name: 'Meena (Kitchen)', role: 'kitchen' },
  { id: 'u4', name: 'Karthik (Sales)', role: 'sales' },
  { id: 'u5', name: 'Guest', role: 'viewer' },
]

/** Next document number: one above the highest existing one, so numbers never repeat. */
const nextNumber = (existing: string[], base: number) =>
  Math.max(base, ...existing.map((n) => Number(n.replace(/\D/g, '')) || 0)) + 1

function applyMovement(ingredientId: string, type: StockMovement['type'], qty: number, note: string, by: string, unitCost?: number): StockMovement {
  const ing = db.ingredients.find((i) => i.id === ingredientId)
  if (!ing) throw new Error('Ingredient not found')
  const signed = signedQty(type, qty)
  if (signed === 0) throw new Error('Quantity must be non-zero')
  if (ing.onHand + signed < 0) throw new Error(`Only ${ing.onHand} ${ing.unit} on hand`)
  ing.onHand = Math.round((ing.onHand + signed) * 1000) / 1000
  if (signed < 0) db.batches = consumeFefo(db.batches, ingredientId, -signed)
  const m: StockMovement = { id: uid('m'), ingredientId, type, qty: signed, unitCost: unitCost ?? ing.costPerUnit, note, at: today(), by }
  db.movements.unshift(m)
  return m
}

export const mockApi: ApiClient = {
  listIngredients: () => latency(db.ingredients),
  saveIngredient: async (i) => { const r = upsert(db.ingredients, i, 'i'); persist(); return latency(r) },
  listBatches: () => latency(db.batches),
  listCategories: () => latency(db.categories),
  saveCategory: async (c) => { const r = upsert(db.categories, c, 'c'); persist(); return latency(r) },
  listSuppliers: () => latency(db.suppliers),
  saveSupplier: async (s) => { const r = upsert(db.suppliers, s, 's'); persist(); return latency(r) },
  listMovements: () => latency(db.movements),
  recordMovement: async ({ ingredientId, type, qty, note, by, lotNo, expiresAt }) => {
    const ing = db.ingredients.find((i) => i.id === ingredientId)
    if (!ing) throw new Error('Ingredient not found')
    const m = applyMovement(ingredientId, type, qty, note, by)
    if (type === 'purchase') {
      // Stock received is a goods receipt, so it books a lot that FEFO can consume later.
      db.batches.push({
        id: uid('b'), ingredientId, lotNo: lotNo?.trim() || `${ing.sku.slice(0, 3)}-${Date.now().toString(36).slice(-5).toUpperCase()}`,
        qty: Math.abs(qty), receivedAt: today(), expiresAt: expiresAt || formatISO(addDays(new Date(), ing.shelfLifeDays), { representation: 'date' }),
      })
    }
    persist(); return latency(m)
  },
  listPurchaseOrders: () => latency(db.purchaseOrders),
  createPurchaseOrder: async ({ supplierId, expectedAt, items }) => {
    if (!items.length) throw new Error('Add at least one line item')
    const n = nextNumber(db.purchaseOrders.map((p) => p.number), 1000)
    const po: PurchaseOrder = { id: uid('p'), number: `PO-${n}`, supplierId, status: 'draft', items, createdAt: today(), expectedAt }
    db.purchaseOrders.push(po); persist(); return latency(po)
  },
  setPurchaseOrderStatus: async (id, status) => {
    const po = db.purchaseOrders.find((p) => p.id === id)
    if (!po) throw new Error('PO not found')
    if (po.status === 'received') throw new Error('Received orders are locked')
    po.status = status; persist(); return latency(po)
  },
  receivePurchaseOrder: async (id, by) => {
    const po = db.purchaseOrders.find((p) => p.id === id)
    if (!po) throw new Error('PO not found')
    if (po.status !== 'approved') throw new Error('Only approved orders can be received')
    for (const it of po.items) {
      const ing = db.ingredients.find((i) => i.id === it.ingredientId)!
      applyMovement(it.ingredientId, 'purchase', it.qty, `${po.number} received`, by, it.unitCost)
      db.batches.push({
        id: uid('b'), ingredientId: it.ingredientId, lotNo: `${ing.sku.slice(0, 3)}-${po.number.slice(3)}`,
        qty: it.qty, receivedAt: today(), expiresAt: formatISO(addDays(new Date(), ing.shelfLifeDays), { representation: 'date' }),
      })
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
    const saved = upsert(db.recipes, r, 'r'); persist(); return latency(saved)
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
    const short = shortages(need, db.ingredients)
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
  listUsers: () => latency(users),
  resetDemoData: async () => { db = fresh(); persist(); return latency(undefined) },
}
