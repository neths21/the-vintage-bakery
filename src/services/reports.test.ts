import { describe, expect, it } from 'vitest'
import { productionRuns, salesOrders } from '../mocks/seed'
import { productionSummary, salesSummary, sinceDate, wastageSummary } from './reports'

const mv = (id: string, type: 'wastage' | 'purchase', qty: number, at: string, ingredientId = 'i1') =>
  ({ id, ingredientId, type, qty, unitCost: 10, note: '', at, by: 'x' })

describe('report roll-ups', () => {
  it('counts delivered orders only, grouped and sorted', () => {
    const s = salesSummary(salesOrders)
    expect(s.orders).toBe(1)
    expect(s.revenue).toBe(60 * 95 + 100 * 48)
    expect(s.byCustomer[0].id).toBe('cu1')
    expect(s.byProduct.map((p) => p.id)).toEqual(['f1', 'f4'])
  })
  it('respects the date window', () => {
    expect(salesSummary(salesOrders, sinceDate(1)).orders).toBe(0)
    expect(salesSummary(salesOrders, sinceDate(30)).orders).toBe(1)
    expect(sinceDate(0)).toBeUndefined()
  })
  it('summarises completed production only', () => {
    const rows = productionSummary(productionRuns)
    expect(rows).toEqual([{ productId: 'f1', runs: 1, units: 200, cost: 11280 }])
  })
  it('values wastage and ignores other movements', () => {
    const rows = wastageSummary([mv('a', 'wastage', -2, '2026-01-02'), mv('b', 'wastage', -3, '2026-01-03'), mv('c', 'purchase', 5, '2026-01-03'), mv('d', 'wastage', -1, '2025-01-01')], '2026-01-01')
    expect(rows).toEqual([{ ingredientId: 'i1', qty: 5, value: 50 }])
  })
})
