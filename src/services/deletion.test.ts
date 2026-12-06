import { describe, expect, it } from 'vitest'
import * as seed from '../mocks/seed'
import { deleteInfo, type DeletionData } from './deletion'

const data = (): DeletionData => structuredClone({
  ingredients: seed.ingredients, finished: seed.finishedProducts, purchaseOrders: seed.purchaseOrders, recipes: seed.recipes,
  productionRuns: seed.productionRuns, equipment: seed.equipment, salesOrders: seed.salesOrders, customers: seed.customers,
  suppliers: seed.suppliers, categories: seed.categories, users: seed.users,
})

describe('deleteInfo', () => {
  it('returns null for unknown records', () => {
    expect(deleteInfo(data(), 'equipment', 'nope')).toBeNull()
  })

  it('lets a machine go and says its history goes too', () => {
    const d = data()
    const info = deleteInfo(d, 'equipment', d.equipment[0].id)!
    expect(info.blocker).toBeNull()
    expect(info.note).toMatch(/maintenance/i)
  })

  it('keeps an ingredient that still has stock', () => {
    const d = data()
    const i = d.ingredients.find((x) => x.onHand > 0)!
    expect(deleteInfo(d, 'ingredient', i.id)!.blocker).toMatch(/in stock/)
  })

  it('allows an empty, unused ingredient', () => {
    const d = data()
    const i = d.ingredients[0]
    i.onHand = 0
    d.recipes = d.recipes.map((r) => ({ ...r, lines: r.lines.filter((l) => l.ingredientId !== i.id) }))
    d.purchaseOrders = d.purchaseOrders.map((p) => ({ ...p, items: p.items.filter((l) => l.ingredientId !== i.id) }))
    expect(deleteInfo(d, 'ingredient', i.id)!.blocker).toBeNull()
  })

  it('keeps received purchase orders, delivered orders and completed runs as records', () => {
    const d = data()
    const po = d.purchaseOrders.find((p) => p.status === 'received')
    if (po) expect(deleteInfo(d, 'purchaseOrder', po.id)!.blocker).not.toBeNull()
    const o = d.salesOrders.find((x) => x.status === 'delivered')
    if (o) expect(deleteInfo(d, 'order', o.id)!.blocker).not.toBeNull()
    const r = d.productionRuns.find((x) => x.status === 'completed')
    if (r) expect(deleteInfo(d, 'productionRun', r.id)!.blocker).not.toBeNull()
  })

  it('keeps customers with orders and suppliers or categories in use', () => {
    const d = data()
    expect(deleteInfo(d, 'customer', d.salesOrders[0].customerId)!.blocker).toMatch(/order/)
    expect(deleteInfo(d, 'supplier', d.ingredients[0].supplierId)!.blocker).not.toBeNull()
    expect(deleteInfo(d, 'category', d.ingredients[0].categoryId)!.blocker).toMatch(/Used by/)
  })

  it('never removes the last active owner', () => {
    const d = data()
    d.users = d.users.map((u) => (u.role === 'owner' ? u : { ...u, role: 'viewer' as const }))
    const owner = d.users.find((u) => u.role === 'owner')!
    expect(deleteInfo(d, 'staff', owner.id)!.blocker).toMatch(/owner/)
  })
})
