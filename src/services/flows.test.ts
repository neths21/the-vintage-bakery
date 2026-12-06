import { beforeEach, describe, expect, it } from 'vitest'
import { mockApi as api } from './mockAdapter'

const ing = async (id: string) => (await api.listIngredients()).find((i) => i.id === id)!
const lots = async (id: string) => (await api.listBatches()).filter((b) => b.ingredientId === id)
const product = async (id: string) => (await api.listFinishedProducts()).find((p) => p.id === id)!
const base = { sku: 'TST-001', name: 'Test flour', categoryId: 'c1', supplierId: 's1', unit: 'kg' as const, reorderLevel: 5, reorderQty: 10, costPerUnit: 10, storage: 'ambient' as const, shelfLifeDays: 30 }

beforeEach(async () => { await api.resetDemoData() })

describe('inventory flow', () => {
  it('opening stock on a new item goes through the ledger and books a lot', async () => {
    const made = await api.saveIngredient({ ...base, onHand: 50 })
    expect((await ing(made.id)).onHand).toBe(50)
    expect((await api.listMovements()).some((m) => m.ingredientId === made.id && m.qty === 50)).toBe(true)
    expect((await lots(made.id)).reduce((s, b) => s + b.qty, 0)).toBe(50)
  })
  it('editing an item never overwrites stock on hand', async () => {
    const before = await ing('i1')
    await api.recordMovement({ ingredientId: 'i1', type: 'wastage', qty: 10, note: 'spill', by: 't' })
    await api.saveIngredient({ ...before, name: 'Renamed' })
    expect((await ing('i1')).onHand).toBe(before.onHand - 10)
  })
  it('stock out never exceeds what is on hand', async () => {
    await expect(api.recordMovement({ ingredientId: 'i7', type: 'production', qty: 1, note: '', by: 't' })).rejects.toThrow()
  })
  it('lots always add up to stock on hand after consumption', async () => {
    await api.recordMovement({ ingredientId: 'i1', type: 'production', qty: 30, note: '', by: 't' })
    expect((await lots('i1')).reduce((s, b) => s + b.qty, 0)).toBe((await ing('i1')).onHand)
  })
})

describe('procurement flow', () => {
  const po = () => api.createPurchaseOrder({ supplierId: 's1', expectedAt: '2030-01-01', items: [{ ingredientId: 'i1', qty: 20, unitCost: 40 }] })
  it('draft, approve, receive adds stock and a lot once', async () => {
    const p = await po()
    await api.setPurchaseOrderStatus(p.id, 'approved')
    const before = await ing('i1')
    await api.receivePurchaseOrder(p.id, 't')
    expect((await ing('i1')).onHand).toBe(before.onHand + 20)
    await expect(api.receivePurchaseOrder(p.id, 't')).rejects.toThrow()
  })
  it('cannot receive a draft or a cancelled order', async () => {
    const p = await po()
    await expect(api.receivePurchaseOrder(p.id, 't')).rejects.toThrow()
    await api.setPurchaseOrderStatus(p.id, 'cancelled')
    await expect(api.receivePurchaseOrder(p.id, 't')).rejects.toThrow()
  })
  it('a cancelled order cannot be re-approved', async () => {
    const p = await po()
    await api.setPurchaseOrderStatus(p.id, 'cancelled')
    await expect(api.setPurchaseOrderStatus(p.id, 'approved')).rejects.toThrow()
  })
  it('rejects bad lines', async () => {
    await expect(api.createPurchaseOrder({ supplierId: 's1', expectedAt: '2030-01-01', items: [{ ingredientId: 'i1', qty: 0, unitCost: 40 }] })).rejects.toThrow()
    await expect(api.createPurchaseOrder({ supplierId: 'nope', expectedAt: '2030-01-01', items: [{ ingredientId: 'i1', qty: 1, unitCost: 40 }] })).rejects.toThrow()
  })
})

describe('production flow', () => {
  it('completing a run consumes ingredients, books movements and adds cups', async () => {
    const run = await api.createProductionRun({ productId: 'f1', batches: 1, plannedFor: '2030-01-01' })
    const flour = await ing('i1'), cups = await product('f1')
    const done = await api.completeProductionRun(run.id, 't')
    expect(done.status).toBe('completed')
    expect((await ing('i1')).onHand).toBe(flour.onHand - 4)
    expect((await product('f1')).unitsInStock).toBe(cups.unitsInStock + 100)
    expect((await api.listMovements()).some((m) => m.note === `${run.number} production`)).toBe(true)
    await expect(api.completeProductionRun(run.id, 't')).rejects.toThrow()
  })
  it('a short run changes nothing', async () => {
    const run = await api.createProductionRun({ productId: 'f4', batches: 1, plannedFor: '2030-01-01' }) // needs dark couverture, none on hand
    const snapshot = JSON.stringify(await api.listIngredients())
    await expect(api.completeProductionRun(run.id, 't')).rejects.toThrow(/Not enough stock/)
    expect(JSON.stringify(await api.listIngredients())).toBe(snapshot)
  })
  it('never consumes expired lots, and refuses when only expired stock is left', async () => {
    // Flour: add an expired lot that expires before the good one, then run production.
    await api.recordMovement({ ingredientId: 'i1', type: 'purchase', qty: 100, note: '', by: 't', expiresAt: '2000-01-01' })
    const run = await api.createProductionRun({ productId: 'f1', batches: 1, plannedFor: '2030-01-01' })
    await api.completeProductionRun(run.id, 't')
    const expired = (await lots('i1')).find((b) => b.expiresAt === '2000-01-01')!
    expect(expired.qty).toBe(100)
    // An item holding only an expired lot cannot be used in production, but can be written off as wastage.
    const only = await api.saveIngredient({ ...base, sku: 'TST-EXP', onHand: 0 })
    await api.recordMovement({ ingredientId: only.id, type: 'purchase', qty: 10, note: '', by: 't', expiresAt: '2000-01-01' })
    await expect(api.recordMovement({ ingredientId: only.id, type: 'production', qty: 1, note: '', by: 't' })).rejects.toThrow(/expired/)
    await api.recordMovement({ ingredientId: only.id, type: 'wastage', qty: 10, note: 'expired', by: 't' })
    expect((await ing(only.id)).onHand).toBe(0)
  })
  it('editing a recipe keeps planned runs consistent', async () => {
    const run = await api.createProductionRun({ productId: 'f1', batches: 1, plannedFor: '2030-01-01' })
    const r = (await api.listRecipes()).find((x) => x.productId === 'f1')!
    await api.saveRecipe({ ...r, yieldUnits: 50 })
    const cups = await product('f1')
    await api.completeProductionRun(run.id, 't')
    expect((await product('f1')).unitsInStock).toBe(cups.unitsInStock + 50)
  })
})

describe('orders flow', () => {
  const order = (qty: number, productId = 'f1') => api.createOrder({ customerId: 'cu1', deliverBy: '2030-01-01', items: [{ productId, qty, unitPrice: 90 }] })
  it('draft, confirm, deliver takes finished stock once', async () => {
    const o = await order(10)
    await expect(api.deliverOrder(o.id)).rejects.toThrow()
    await api.setOrderStatus(o.id, 'confirmed')
    const before = await product('f1')
    await api.deliverOrder(o.id)
    expect((await product('f1')).unitsInStock).toBe(before.unitsInStock - 10)
    await expect(api.deliverOrder(o.id)).rejects.toThrow()
    await expect(api.setOrderStatus(o.id, 'cancelled')).rejects.toThrow()
  })
  it('a short order changes nothing', async () => {
    const o = await order(99999)
    await api.setOrderStatus(o.id, 'confirmed')
    const before = await product('f1')
    await expect(api.deliverOrder(o.id)).rejects.toThrow(/Not enough finished stock/)
    expect((await product('f1')).unitsInStock).toBe(before.unitsInStock)
  })
})

describe('staff flow', () => {
  it('keeps one active owner', async () => {
    await expect(api.saveUser({ id: 'u1', name: 'Asha (Owner)', role: 'owner', active: false })).rejects.toThrow()
    await expect(api.saveUser({ id: 'u1', name: 'Asha (Owner)', role: 'viewer', active: true })).rejects.toThrow()
    await api.saveUser({ name: 'Second owner', role: 'owner', active: true })
    await api.saveUser({ id: 'u1', name: 'Asha (Owner)', role: 'owner', active: false })
  })
})

describe('end to end chain', () => {
  it('purchase, produce, sell and report stay consistent, and lots always match on-hand', async () => {
    // Dark couverture is out of stock, so the cookie recipe cannot run until a PO is received.
    const run = await api.createProductionRun({ productId: 'f4', batches: 1, plannedFor: '2030-01-01' })
    await expect(api.completeProductionRun(run.id, 't')).rejects.toThrow(/Not enough stock/)
    const po = await api.createPurchaseOrder({ supplierId: 's3', expectedAt: '2030-01-01', items: [{ ingredientId: 'i7', qty: 10, unitCost: 700 }] })
    await api.setPurchaseOrderStatus(po.id, 'approved')
    await api.receivePurchaseOrder(po.id, 't')
    const cups = (await product('f4')).unitsInStock
    await api.completeProductionRun(run.id, 't')
    expect((await product('f4')).unitsInStock).toBe(cups + 100)
    expect((await ing('i7')).onHand).toBe(7)

    const order = await api.createOrder({ customerId: 'cu1', deliverBy: '2030-01-01', items: [{ productId: 'f4', qty: 30, unitPrice: 50 }] })
    await api.setOrderStatus(order.id, 'confirmed')
    await api.deliverOrder(order.id)
    expect((await product('f4')).unitsInStock).toBe(cups + 70)

    const { salesSummary, productionSummary } = await import('./reports')
    expect(salesSummary(await api.listOrders()).revenue).toBe(60 * 95 + 100 * 48 + 30 * 50)
    expect(productionSummary(await api.listProductionRuns()).find((r) => r.productId === 'f4')?.units).toBe(100)

    for (const i of await api.listIngredients()) {
      const sum = (await lots(i.id)).reduce((s, b) => s + b.qty, 0)
      expect(Math.abs(sum - i.onHand), `${i.name} lots vs on-hand`).toBeLessThan(0.001)
    }
  })
})

describe('category and item code flow', () => {
  it('new items take the next code in their category, edits keep it', async () => {
    const a = await api.saveIngredient({ ...base, onHand: 0 }) // category c1 is DRY
    expect(a.sku).toBe('DRY-003')
    const b = await api.saveIngredient({ ...base, categoryId: 'c2', onHand: 0 })
    expect(b.sku).toBe('DAI-004')
    const edited = await api.saveIngredient({ ...a, categoryId: 'c3', name: 'Moved' })
    expect(edited.sku).toBe('DRY-003')
  })
  it('refuses a non ingredient category for an ingredient', async () => {
    await expect(api.saveIngredient({ ...base, categoryId: 'c6', onHand: 0 })).rejects.toThrow(/ingredient category/)
  })
  it('keeps codes and names unique and locks type and code once items are filed', async () => {
    await expect(api.saveCategory({ name: 'Another', description: '', code: 'DRY', scope: 'ingredient' })).rejects.toThrow(/already used/)
    await expect(api.saveCategory({ name: 'packaging', description: '', code: 'PKX', scope: 'ingredient' })).rejects.toThrow(/name already exists/)
    const dry = (await api.listCategories()).find((c) => c.id === 'c1')!
    await expect(api.saveCategory({ ...dry, scope: 'product' })).rejects.toThrow(/type cannot change/)
    await expect(api.saveCategory({ ...dry, code: 'FLO' })).rejects.toThrow(/code cannot change/)
    await expect(api.saveCategory({ ...dry, name: 'Flour and dry goods' })).resolves.toBeTruthy()
    const empty = await api.saveCategory({ name: 'Spare', description: '', code: 'SPR', scope: 'ingredient' })
    await expect(api.saveCategory({ ...empty, code: 'SPX', scope: 'product' })).resolves.toBeTruthy()
  })
})
