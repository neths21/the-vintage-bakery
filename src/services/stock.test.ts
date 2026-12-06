import { describe, expect, it } from 'vitest'
import { consumeFefo, nextCode, deriveAlerts, usableQty, withUsableStock, expiredLots, expiringSoonLots, expiryState, signedQty, stockStatus } from './stock'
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
  it('excludes expired lots from usable stock and from production consumption', () => {
    const now = new Date('2026-06-10')
    const bs = [
      { id: 'old', ingredientId: 'x', lotNo: 'OLD', qty: 4, receivedAt: '', expiresAt: '2026-06-01' },
      { id: 'new', ingredientId: 'x', lotNo: 'NEW', qty: 6, receivedAt: '', expiresAt: '2026-07-01' },
    ]
    expect(usableQty(bs, 'x', now)).toBe(6)
    expect(withUsableStock([{ ...ingredients[0], id: 'x', onHand: 10 }], bs, now)[0].onHand).toBe(6)
    const used = consumeFefo(bs, 'x', 5, { skipExpired: true, now })
    expect(used.find((b) => b.id === 'old')!.qty).toBe(4)
    expect(used.find((b) => b.id === 'new')!.qty).toBe(1)
    // Without the option (wastage, adjustments) the expired lot is written off first.
    expect(consumeFefo(bs, 'x', 5).find((b) => b.id === 'old')!.qty).toBe(0)
  })

  it('hands out the next item code for a prefix', () => {
    expect(nextCode('ING', [])).toBe('ING-001')
    expect(nextCode('ING', ['ING-001', 'ING-009', 'TUB-050'])).toBe('ING-010')
    expect(nextCode('TUB', ['ING-001', 'TUB-001'])).toBe('TUB-002')
  })
})
