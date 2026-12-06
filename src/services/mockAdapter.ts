import { addDays, formatISO } from 'date-fns'
import * as seed from '../mocks/seed'
import type {
  Batch, Category, FinishedProduct, Ingredient, PurchaseOrder, StockMovement, Supplier, User,
} from '../types'
import type { ApiClient } from './api'
import { consumeFefo, deriveAlerts, signedQty } from './stock'

interface Db {
  ingredients: Ingredient[]; batches: Batch[]; categories: Category[]; suppliers: Supplier[]
  movements: StockMovement[]; purchaseOrders: PurchaseOrder[]; finished: FinishedProduct[]
  readAlerts: string[]
}
const KEY = 'vb-erp-db-v1'
const fresh = (): Db => structuredClone({
  ingredients: seed.ingredients, batches: seed.batches, categories: seed.categories,
  suppliers: seed.suppliers, movements: seed.movements, purchaseOrders: seed.purchaseOrders,
  finished: seed.finishedProducts, readAlerts: [] as string[],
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
  recordMovement: async ({ ingredientId, type, qty, note, by }) => {
    const m = applyMovement(ingredientId, type, qty, note, by); persist(); return latency(m)
  },
  listPurchaseOrders: () => latency(db.purchaseOrders),
  createPurchaseOrder: async ({ supplierId, expectedAt, items }) => {
    if (!items.length) throw new Error('Add at least one line item')
    const n = 1000 + db.purchaseOrders.length + 1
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
  listAlerts: () => latency(deriveAlerts(db.ingredients, db.batches, db.readAlerts)),
  markAlertRead: async (id) => { if (!db.readAlerts.includes(id)) db.readAlerts.push(id); persist(); return latency(undefined) },
  listUsers: () => latency(users),
  resetDemoData: async () => { db = fresh(); persist(); return latency(undefined) },
}
