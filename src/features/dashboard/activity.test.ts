import { describe, expect, it } from 'vitest'
import { ingredients } from '../../mocks/seed'
import type { StockMovement } from '../../types'
import { buildActivity } from './activity'

const now = new Date('2026-12-06T10:00:00')
const mv = (id: string, at: string, qty: number): StockMovement =>
  ({ id, ingredientId: ingredients[0].id, type: qty > 0 ? 'purchase' : 'production', qty, unitCost: 10, note: '', at, by: 'x' })

describe('buildActivity', () => {
  it('returns empty buckets and total 0 when there are no movements', () => {
    const r = buildActivity([], ingredients, 30, now)
    expect(r.total).toBe(0)
    expect(r.buckets).toHaveLength(30)
    expect(r.buckets.every((b) => b.inCount === 0 && b.outCount === 0)).toBe(true)
  })
  it('separates inbound from outbound and totals value', () => {
    const r = buildActivity([mv('a', '2026-12-06', 5), mv('b', '2026-12-06', -3), mv('c', '2026-12-05', -2)], ingredients, 7, now)
    const last = r.buckets[r.buckets.length - 1]
    expect([last.inCount, last.outCount, last.inValue, last.outValue]).toEqual([1, 1, 50, 30])
    expect(last.inLines[0]).toContain('+5')
    expect(r.total).toBe(3)
  })
  it('ignores movements outside the window and buckets 90 days by week', () => {
    const r = buildActivity([mv('old', '2026-08-01', 5), mv('in', '2026-11-20', 5)], ingredients, 90, now)
    expect(r.total).toBe(1)
    expect(r.buckets).toHaveLength(13)
  })
})
