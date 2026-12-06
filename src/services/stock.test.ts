import { describe, expect, it } from 'vitest'
import { consumeFefo, deriveAlerts, signedQty, stockStatus } from './stock'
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
})
