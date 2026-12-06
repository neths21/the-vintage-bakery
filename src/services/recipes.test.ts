import { describe, expect, it } from 'vitest'
import { ingredients, recipes } from '../mocks/seed'
import { batchCost, batchesPossible, costPerUnit, marginPct, scaleByBatches, scaleLines, shortages } from './recipes'

const ings = [
  { ...ingredients[0], id: 'a', onHand: 10, costPerUnit: 10 },
  { ...ingredients[0], id: 'b', onHand: 3, costPerUnit: 100 },
]
const r = { yieldUnits: 10, lines: [{ ingredientId: 'a', qty: 2 }, { ingredientId: 'b', qty: 1 }] }

describe('recipe logic', () => {
  it('costs a batch and a unit', () => {
    expect(batchCost(r.lines, ings)).toBe(120)
    expect(costPerUnit(r, ings)).toBe(12)
  })
  it('guards zero yield and unknown ingredients', () => {
    expect(costPerUnit({ ...r, yieldUnits: 0 }, ings)).toBe(0)
    expect(batchCost([{ ingredientId: 'zzz', qty: 5 }], ings)).toBe(0)
  })
  it('computes margin', () => {
    expect(marginPct(100, 40)).toBe(60)
    expect(marginPct(0, 40)).toBe(0)
  })
  it('finds the limiting ingredient', () => {
    expect(batchesPossible(r.lines, ings)).toEqual({ batches: 3, limitingId: 'b' })
    expect(batchesPossible([{ ingredientId: 'zzz', qty: 1 }], ings).batches).toBe(0)
  })
  it('scales to a target', () => {
    expect(scaleLines(r, 5).map((l) => l.qty)).toEqual([1, 0.5])
  })
  it('scales by batches and reports shortages', () => {
    const need = scaleByBatches(r.lines, 4)
    expect(need.map((l) => l.qty)).toEqual([8, 4])
    expect(shortages(need, ings)).toEqual([{ ingredientId: 'b', name: ings[1].name, unit: ings[1].unit, short: 1 }])
    expect(shortages(scaleByBatches(r.lines, 1), ings)).toEqual([])
  })
  it('seed recipes reference real ingredients and unique products', () => {
    const ids = new Set(ingredients.map((i) => i.id))
    for (const rec of recipes) for (const l of rec.lines) expect(ids.has(l.ingredientId)).toBe(true)
    expect(new Set(recipes.map((x) => x.productId)).size).toBe(recipes.length)
  })
})
