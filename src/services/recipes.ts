// Pure recipe logic: costing, margin and how much stock can cover. Unit-tested.
import type { Ingredient, Recipe, RecipeLine } from '../types'

const byId = (ingredients: Ingredient[]) => new Map(ingredients.map((i) => [i.id, i]))

export const lineCost = (l: RecipeLine, ingredients: Ingredient[]) =>
  l.qty * (byId(ingredients).get(l.ingredientId)?.costPerUnit ?? 0)

/** Cost of one batch at current ingredient prices. */
export const batchCost = (lines: RecipeLine[], ingredients: Ingredient[]) => {
  const map = byId(ingredients)
  return lines.reduce((s, l) => s + l.qty * (map.get(l.ingredientId)?.costPerUnit ?? 0), 0)
}

export const costPerUnit = (r: Pick<Recipe, 'lines' | 'yieldUnits'>, ingredients: Ingredient[]) =>
  r.yieldUnits > 0 ? batchCost(r.lines, ingredients) / r.yieldUnits : 0

/** Gross margin as a percentage of price. Zero when there is no price. */
export const marginPct = (price: number, unitCost: number) =>
  price > 0 ? ((price - unitCost) / price) * 100 : 0

/** Whole batches the current stock covers, and the ingredient that runs out first. */
export function batchesPossible(lines: RecipeLine[], ingredients: Ingredient[]): { batches: number; limitingId?: string } {
  const map = byId(ingredients)
  let best = Infinity
  let limitingId: string | undefined
  for (const l of lines) {
    const have = map.get(l.ingredientId)?.onHand ?? 0
    const n = l.qty > 0 ? Math.floor(have / l.qty) : Infinity
    if (n < best) { best = n; limitingId = l.ingredientId }
  }
  return { batches: best === Infinity ? 0 : best, limitingId }
}

/** Ingredient quantities needed to make a target number of units, rounded to 3 places. */
export const scaleLines = (r: Pick<Recipe, 'lines' | 'yieldUnits'>, targetUnits: number): RecipeLine[] =>
  r.lines.map((l) => ({ ...l, qty: Math.round((l.qty * targetUnits / r.yieldUnits) * 1000) / 1000 }))

/** Ingredient quantities for a whole number of batches. */
export const scaleByBatches = (lines: RecipeLine[], batches: number): RecipeLine[] =>
  lines.map((l) => ({ ...l, qty: Math.round(l.qty * batches * 1000) / 1000 }))

export interface Shortage { ingredientId: string; name: string; unit: Ingredient['unit']; short: number }
/** Lines the current stock cannot cover, with the missing amount. */
export function shortages(needed: RecipeLine[], ingredients: Ingredient[]): Shortage[] {
  const map = byId(ingredients)
  const out: Shortage[] = []
  for (const l of needed) {
    const i = map.get(l.ingredientId)
    const have = i?.onHand ?? 0
    if (l.qty > have) out.push({ ingredientId: l.ingredientId, name: i?.name ?? 'Unknown', unit: i?.unit ?? 'pcs', short: Math.round((l.qty - have) * 1000) / 1000 })
  }
  return out
}
