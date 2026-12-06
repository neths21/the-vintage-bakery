// Pure stock logic: shared by the mock adapter and unit-tested.
import type { Alert, Batch, Ingredient, POItem, StockMovement } from '../types'
import { daysUntil } from '../lib/format'

export const EXPIRY_WINDOW_DAYS = 7

export type ExpiryState = 'expired' | 'soon' | 'ok'
/** Days left is negative once a lot has expired. Today counts as 0 days left, still usable. */
export const expiryState = (daysLeft: number): ExpiryState =>
  daysLeft < 0 ? 'expired' : daysLeft <= EXPIRY_WINDOW_DAYS ? 'soon' : 'ok'
export const lotDaysLeft = (b: Pick<Batch, 'expiresAt'>, now = new Date()) => daysUntil(b.expiresAt, now)

/** Lots with stock that expire within the next 7 days. Already expired lots are not included. */
export const expiringSoonLots = (batches: Batch[], now = new Date()) =>
  batches.filter((b) => b.qty > 0 && expiryState(lotDaysLeft(b, now)) === 'soon')
/** Lots with stock that are past their expiry date. */
export const expiredLots = (batches: Batch[], now = new Date()) =>
  batches.filter((b) => b.qty > 0 && expiryState(lotDaysLeft(b, now)) === 'expired')

export type StockStatus = 'out' | 'low' | 'ok'
export const stockStatus = (i: Pick<Ingredient, 'onHand' | 'reorderLevel'>): StockStatus =>
  i.onHand <= 0 ? 'out' : i.onHand < i.reorderLevel ? 'low' : 'ok'

export const stockValue = (items: Ingredient[]) =>
  items.reduce((s, i) => s + i.onHand * i.costPerUnit, 0)

export const poTotal = (items: POItem[]) => items.reduce((s, i) => s + i.qty * i.unitCost, 0)

/** Sign-normalise a movement: purchases/adjustments-in are +, usage/wastage are −. */
export function signedQty(type: StockMovement['type'], qty: number): number {
  const q = Math.abs(qty)
  if (type === 'purchase') return q
  if (type === 'production' || type === 'wastage') return -q
  return qty // adjustment keeps caller's sign
}

/** Stock that can still be used: lots past their expiry date are excluded. */
export const usableQty = (batches: Batch[], ingredientId: string, now = new Date()) =>
  batches
    .filter((b) => b.ingredientId === ingredientId && b.qty > 0 && expiryState(lotDaysLeft(b, now)) !== 'expired')
    .reduce((s, b) => s + b.qty, 0)

/** Ingredients with on-hand replaced by usable (unexpired) stock, for production planning. */
export const withUsableStock = (ingredients: Ingredient[], batches: Batch[], now = new Date()): Ingredient[] =>
  ingredients.map((i) => ({ ...i, onHand: usableQty(batches, i.id, now) }))

/**
 * Consume qty from batches FEFO (first-expiry-first-out). Returns updated batches.
 * With skipExpired (used for production) lots past their expiry date are left untouched.
 */
export function consumeFefo(batches: Batch[], ingredientId: string, qty: number, opts: { skipExpired?: boolean; now?: Date } = {}): Batch[] {
  let remaining = qty
  const mine = batches
    .filter((b) => b.ingredientId === ingredientId && b.qty > 0 && !(opts.skipExpired && expiryState(lotDaysLeft(b, opts.now)) === 'expired'))
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
  const taken = new Map<string, number>()
  for (const b of mine) {
    if (remaining <= 0) break
    const t = Math.min(b.qty, remaining)
    taken.set(b.id, t)
    remaining -= t
  }
  return batches.map((b) => (taken.has(b.id) ? { ...b, qty: b.qty - taken.get(b.id)! } : b))
}

export function deriveAlerts(ingredients: Ingredient[], batches: Batch[], readIds: string[], now = new Date()): Alert[] {
  const out: Alert[] = []
  for (const i of ingredients) {
    const s = stockStatus(i)
    if (s === 'out') out.push(mk('out_of_stock', i, `${i.name} is out of stock`))
    else if (s === 'low')
      out.push(mk('low_stock', i, `${i.name} is below reorder level (${i.onHand} / ${i.reorderLevel} ${i.unit})`))
    const mine = batches.filter((b) => b.ingredientId === i.id)
    const expired = expiredLots(mine, now)[0]
    if (expired) out.push(mk('expired', i, `${i.name} lot ${expired.lotNo} expired ${Math.abs(lotDaysLeft(expired, now))}d ago`))
    const soon = expiringSoonLots(mine, now)[0]
    if (soon) out.push(mk('expiring', i, `${i.name} lot ${soon.lotNo} expires in ${lotDaysLeft(soon, now)}d`))
  }
  return out.map((a) => ({ ...a, read: readIds.includes(a.id) }))
  function mk(kind: Alert['kind'], i: Ingredient, message: string): Alert {
    return { id: `${kind}:${i.id}`, kind, ingredientId: i.id, message, read: false }
  }
}

/** Next item code for a prefix, one above the highest in use: ING-001, ING-002, and so on. */
export const nextCode = (prefix: string, existing: string[]) => {
  const used = existing.filter((c) => c.startsWith(`${prefix}-`)).map((c) => Number(c.slice(prefix.length + 1)) || 0)
  return `${prefix}-${String(Math.max(0, ...used) + 1).padStart(3, '0')}`
}
