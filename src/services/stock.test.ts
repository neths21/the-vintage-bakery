import { describe, expect, it } from 'vitest'
import { consumeFefo, deriveAlerts, expiredLots, expiringSoonLots, expiryState, signedQty, stockStatus } from './stock'
import { batches, ingredients } from '../mocks/seed'

describe('stock logic', () => {
  it('classifies status', () => {
    expect(stockStatus({ onHand: 0, reorderLevel: 5 })).toBe('out')
    expect(stockStatus({ onHand: 4, reorderLevel: 5 })).toBe('low')
    expect(stockStatus({ onHand: 5, reorderLevel: 5 })).toBe('ok')
  })
  it('signs movements', () => {
    expect(signedQty('wastage', 3)).toBe(-3)
    expect(signedQty('purchase', -3)).toBe(3)
    expect(signedQty('adjustment', -2)).toBe(-2)
  })
  it('consumes earliest-expiry first', () => {
    const bs = [
      { id: 'a', ingredientId: 'x', lotNo: 'A', qty: 5, receivedAt: '', expiresAt: '2026-01-10' },
      { id: 'b', ingredientId: 'x', lotNo: 'B', qty: 5, receivedAt: '', expiresAt: '2026-01-05' },
    ]
    const r = consumeFefo(bs, 'x', 7)
    expect(r.find((b) => b.id === 'b')!.qty).toBe(0)
    expect(r.find((b) => b.id === 'a')!.qty).toBe(3)
  })
  it('derives alerts from seed', () => {
    const a = deriveAlerts(ingredients, batches, [])
    expect(a.some((x) => x.kind === 'out_of_stock')).toBe(true)
    expect(a.some((x) => x.kind === 'low_stock')).toBe(true)
    expect(a.some((x) => x.kind === 'expiring')).toBe(true)
  })
  it('classifies expiry and keeps expired lots out of the soon count', () => {
    expect(expiryState(-1)).toBe('expired')
    expect(expiryState(0)).toBe('soon')
    expect(expiryState(7)).toBe('soon')
    expect(expiryState(8)).toBe('ok')
    const now = new Date('2026-12-06T10:00:00')
    const lot = (id: string, expiresAt: string, qty = 5) => ({ id, ingredientId: 'x', lotNo: id, qty, receivedAt: '', expiresAt })
    const bs = [lot('old', '2026-12-04'), lot('today', '2026-12-06'), lot('soon', '2026-12-10'), lot('far', '2027-02-01'), lot('empty', '2026-12-08', 0)]
    expect(expiringSoonLots(bs, now).map((b) => b.id)).toEqual(['today', 'soon'])
    expect(expiredLots(bs, now).map((b) => b.id)).toEqual(['old'])
  })
  it('raises a separate expired alert', () => {
    const now = new Date('2026-12-06T10:00:00')
    const ing = [{ ...ingredients[0], id: 'x', onHand: 100, reorderLevel: 1 }]
    const bs = [{ id: 'b', ingredientId: 'x', lotNo: 'L1', qty: 3, receivedAt: '', expiresAt: '2026-12-03' }]
    const a = deriveAlerts(ing, bs, [], now)
    expect(a.map((x) => x.kind)).toEqual(['expired'])
    expect(a[0].message).toContain('expired 3d ago')
  })
})
