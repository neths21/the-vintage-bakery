import type {
  Category, Customer, Equipment, FinishedProduct, Ingredient, ProductionRun, PurchaseOrder, Recipe, SalesOrder, Supplier, User,
} from '../types'
import { hasActiveOwner } from './staff'

export type DeletableKind =
  | 'ingredient' | 'finished' | 'purchaseOrder' | 'recipe' | 'productionRun' | 'equipment'
  | 'order' | 'customer' | 'supplier' | 'category' | 'staff'

export interface DeletionData {
  ingredients: Ingredient[]; finished: FinishedProduct[]; purchaseOrders: PurchaseOrder[]; recipes: Recipe[]
  productionRuns: ProductionRun[]; equipment: Equipment[]; salesOrders: SalesOrder[]; customers: Customer[]
  suppliers: Supplier[]; categories: Category[]; users: User[]
}

/** What the confirm page shows. blocker is why the record must stay, note is what else goes with it. */
export interface DeleteInfo { name: string; blocker: string | null; note: string | null }

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** Pure delete rules. Returns null when the record does not exist. */
export function deleteInfo(d: DeletionData, kind: DeletableKind, id: string): DeleteInfo | null {
  const ok = (name: string, note: string | null = null): DeleteInfo => ({ name, blocker: null, note })
  const stay = (name: string, blocker: string): DeleteInfo => ({ name, blocker, note: null })

  switch (kind) {
    case 'ingredient': {
      const i = d.ingredients.find((x) => x.id === id); if (!i) return null
      if (i.onHand !== 0) return stay(i.name, `${i.onHand} ${i.unit} is still in stock. Write it off with a stock movement first.`)
      const recipes = d.recipes.filter((r) => r.lines.some((l) => l.ingredientId === id)).length
      if (recipes) return stay(i.name, `Used in ${plural(recipes, 'recipe')}. Remove it from them first.`)
      const pos = d.purchaseOrders.filter((p) => (p.status === 'draft' || p.status === 'approved') && p.items.some((l) => l.ingredientId === id)).length
      if (pos) return stay(i.name, `On ${plural(pos, 'open purchase order')}. Receive or cancel them first.`)
      return ok(i.name, 'Past stock movements stay in the ledger.')
    }
    case 'finished': {
      const p = d.finished.find((x) => x.id === id); if (!p) return null
      if (p.unitsInStock > 0) return stay(p.name, `${p.unitsInStock} units are still in stock.`)
      if (d.recipes.some((r) => r.productId === id)) return stay(p.name, 'It has a recipe. Delete the recipe first.')
      const runs = d.productionRuns.filter((r) => r.productId === id && r.status === 'planned').length
      if (runs) return stay(p.name, `${plural(runs, 'planned production run')} use it. Cancel or delete them first.`)
      const orders = d.salesOrders.filter((o) => (o.status === 'draft' || o.status === 'confirmed') && o.items.some((l) => l.productId === id)).length
      if (orders) return stay(p.name, `On ${plural(orders, 'open order')}. Deliver or cancel them first.`)
      return ok(p.name)
    }
    case 'purchaseOrder': {
      const p = d.purchaseOrders.find((x) => x.id === id); if (!p) return null
      if (p.status === 'received') return stay(p.number, 'Received orders are kept as a purchase record.')
      return ok(p.number)
    }
    case 'recipe': {
      const r = d.recipes.find((x) => x.id === id); if (!r) return null
      const name = d.finished.find((f) => f.id === r.productId)?.name ?? 'Recipe'
      const runs = d.productionRuns.filter((x) => x.productId === r.productId && x.status === 'planned').length
      if (runs) return stay(name, `${plural(runs, 'planned production run')} use it. Cancel or delete them first.`)
      return ok(name)
    }
    case 'productionRun': {
      const r = d.productionRuns.find((x) => x.id === id); if (!r) return null
      if (r.status === 'completed') return stay(r.number, 'Completed runs are kept: they booked ingredient use and finished stock.')
      return ok(r.number)
    }
    case 'equipment': {
      const e = d.equipment.find((x) => x.id === id); if (!e) return null
      return ok(e.name, 'Its maintenance history is deleted with it.')
    }
    case 'order': {
      const o = d.salesOrders.find((x) => x.id === id); if (!o) return null
      if (o.status === 'delivered') return stay(o.number, 'Delivered orders are kept as a sales record.')
      if (o.status === 'confirmed') return stay(o.number, 'Cancel the order first.')
      return ok(o.number)
    }
    case 'customer': {
      const c = d.customers.find((x) => x.id === id); if (!c) return null
      const n = d.salesOrders.filter((o) => o.customerId === id).length
      if (n) return stay(c.name, `Has ${plural(n, 'order')}. Customers with orders are kept.`)
      return ok(c.name)
    }
    case 'supplier': {
      const s = d.suppliers.find((x) => x.id === id); if (!s) return null
      const n = d.ingredients.filter((i) => i.supplierId === id).length + d.equipment.filter((e) => e.supplierId === id).length + d.purchaseOrders.filter((p) => p.supplierId === id).length
      if (n) return stay(s.name, `Linked to ${plural(n, 'item or order', 'items and orders')}. Move them to another supplier first.`)
      return ok(s.name)
    }
    case 'category': {
      const c = d.categories.find((x) => x.id === id); if (!c) return null
      const n = d.ingredients.filter((i) => i.categoryId === id).length + d.finished.filter((f) => f.categoryId === id).length + d.equipment.filter((e) => e.categoryId === id).length
      if (n) return stay(c.name, `Used by ${plural(n, 'item')}. Move them to another category first.`)
      return ok(c.name)
    }
    case 'staff': {
      const u = d.users.find((x) => x.id === id); if (!u) return null
      if (!hasActiveOwner(d.users.filter((x) => x.id !== id))) return stay(u.name, 'At least one active owner is required.')
      return ok(u.name)
    }
  }
}
