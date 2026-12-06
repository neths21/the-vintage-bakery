// Pure order logic: totals and finished-goods availability. Unit-tested.
import type { FinishedProduct, OrderItem } from '../types'

export const orderTotal = (items: OrderItem[]) => items.reduce((s, i) => s + i.qty * i.unitPrice, 0)
export const orderUnits = (items: OrderItem[]) => items.reduce((s, i) => s + i.qty, 0)

export interface ProductShortfall { productId: string; name: string; short: number }
/** Products whose cups on hand cannot cover the order, with the missing count. */
export function productShortfalls(items: OrderItem[], products: FinishedProduct[]): ProductShortfall[] {
  const out: ProductShortfall[] = []
  for (const it of items) {
    const p = products.find((x) => x.id === it.productId)
    const have = p?.unitsInStock ?? 0
    if (it.qty > have) out.push({ productId: it.productId, name: p?.name ?? 'Unknown', short: it.qty - have })
  }
  return out
}
