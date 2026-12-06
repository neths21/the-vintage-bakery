import { describe, expect, it } from 'vitest'
import { customers, finishedProducts, salesOrders } from '../mocks/seed'
import { orderTotal, orderUnits, productDemand, productShortfalls } from './orders'

const items = [{ productId: 'f1', qty: 10, unitPrice: 95 }, { productId: 'f3', qty: 5, unitPrice: 100 }]

describe('order logic', () => {
  it('totals value and units', () => {
    expect(orderTotal(items)).toBe(1450)
    expect(orderUnits(items)).toBe(15)
    expect(orderTotal([])).toBe(0)
  })
  it('reports shortfalls only where stock is short', () => {
    const products = finishedProducts.map((p) => (p.id === 'f3' ? { ...p, unitsInStock: 2 } : p))
    expect(productShortfalls(items, products)).toEqual([{ productId: 'f3', name: 'Tiramisu', short: 3 }])
    expect(productShortfalls([{ productId: 'zzz', qty: 1, unitPrice: 1 }], products)[0].short).toBe(1)
  })
  it('seed orders reference real customers and products', () => {
    for (const o of salesOrders) {
      expect(customers.some((c) => c.id === o.customerId)).toBe(true)
      for (const i of o.items) expect(finishedProducts.some((p) => p.id === i.productId)).toBe(true)
    }
  })
  it('counts open demand per product, confirmed apart from draft', () => {
    expect(productDemand(salesOrders, 'f3')).toEqual({ confirmed: 40, draft: 0 })
    expect(productDemand(salesOrders, 'f2')).toEqual({ confirmed: 0, draft: 80 })
    expect(productDemand(salesOrders, 'f1')).toEqual({ confirmed: 0, draft: 0 }) // delivered orders are not demand
  })
})
