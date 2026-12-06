// Pure report roll-ups over existing data. Unit-tested.
import { subDays, formatISO } from 'date-fns'
import type { ProductionRun, SalesOrder, StockMovement } from '../types'

/** ISO date `days` back from now, or undefined for "all time". */
export const sinceDate = (days: number, now = new Date()) =>
  days > 0 ? formatISO(subDays(now, days), { representation: 'date' }) : undefined

const inRange = (iso: string | undefined, since?: string) => !!iso && (!since || iso >= since)

export interface SalesRow { id: string; orders: number; units: number; revenue: number }
export interface SalesSummary { revenue: number; orders: number; units: number; byCustomer: SalesRow[]; byProduct: SalesRow[] }

/** Delivered orders only, by delivery date. Rows are sorted by revenue, highest first. */
export function salesSummary(orders: SalesOrder[], since?: string): SalesSummary {
  const cust = new Map<string, SalesRow>()
  const prod = new Map<string, SalesRow>()
  let revenue = 0, units = 0, count = 0
  for (const o of orders) {
    if (o.status !== 'delivered' || !inRange(o.deliveredAt, since)) continue
    count++
    const c = cust.get(o.customerId) ?? { id: o.customerId, orders: 0, units: 0, revenue: 0 }
    c.orders++
    for (const it of o.items) {
      const v = it.qty * it.unitPrice
      revenue += v; units += it.qty; c.units += it.qty; c.revenue += v
      const p = prod.get(it.productId) ?? { id: it.productId, orders: 0, units: 0, revenue: 0 }
      p.orders++; p.units += it.qty; p.revenue += v
      prod.set(it.productId, p)
    }
    cust.set(o.customerId, c)
  }
  const sort = (m: Map<string, SalesRow>) => [...m.values()].sort((a, b) => b.revenue - a.revenue)
  return { revenue, orders: count, units, byCustomer: sort(cust), byProduct: sort(prod) }
}

export interface ProductionRow { productId: string; runs: number; units: number; cost: number }
/** Completed runs by completion date, grouped by product. Cost is the ingredient cost booked at completion. */
export function productionSummary(runs: ProductionRun[], since?: string): ProductionRow[] {
  const m = new Map<string, ProductionRow>()
  for (const r of runs) {
    if (r.status !== 'completed' || !inRange(r.completedAt, since)) continue
    const row = m.get(r.productId) ?? { productId: r.productId, runs: 0, units: 0, cost: 0 }
    row.runs++; row.units += r.units; row.cost += r.totalCost ?? 0
    m.set(r.productId, row)
  }
  return [...m.values()].sort((a, b) => b.units - a.units)
}

export interface WastageRow { ingredientId: string; qty: number; value: number }
/** Wastage movements by ingredient, valued at the cost booked on each movement. */
export function wastageSummary(movements: StockMovement[], since?: string): WastageRow[] {
  const m = new Map<string, WastageRow>()
  for (const mv of movements) {
    if (mv.type !== 'wastage' || !inRange(mv.at, since)) continue
    const row = m.get(mv.ingredientId) ?? { ingredientId: mv.ingredientId, qty: 0, value: 0 }
    row.qty += Math.abs(mv.qty); row.value += Math.abs(mv.qty) * mv.unitCost
    m.set(mv.ingredientId, row)
  }
  return [...m.values()].sort((a, b) => b.value - a.value)
}
