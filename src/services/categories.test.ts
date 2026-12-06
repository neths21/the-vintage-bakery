import { describe, expect, it } from 'vitest'
import { categories, equipment, finishedProducts, ingredients } from '../mocks/seed'
import { categoryProblems, categoryUsage, deriveCode } from './categories'

const lists = { ingredients, finished: finishedProducts, equipment }

describe('category rules', () => {
  it('counts the items filed under a category across all three lists', () => {
    expect(categoryUsage('c1', lists)).toBe(ingredients.filter((i) => i.categoryId === 'c1').length)
    expect(categoryUsage('nope', lists)).toBe(0)
  })
  it('rejects a duplicate code or a duplicate name within the same type', () => {
    const c = categories[0]
    expect(categoryProblems({ id: 'new', name: 'Other', code: c.code, scope: c.scope }, categories, 0)[0]).toMatch(/code/)
    expect(categoryProblems({ id: 'new', name: c.name.toUpperCase(), code: 'ZZZ', scope: c.scope }, categories, 0)[0]).toMatch(/name/)
    expect(categoryProblems({ id: 'new', name: c.name, code: 'ZZZ', scope: 'equipment' }, categories, 0)).toEqual([])
  })
  it('locks type and code once items are filed, but allows renaming', () => {
    const c = categories[0]
    expect(categoryProblems({ ...c, scope: 'product' }, categories, 3)[0]).toMatch(/type/)
    expect(categoryProblems({ ...c, code: 'ZZZ' }, categories, 3)[0]).toMatch(/code/)
    expect(categoryProblems({ ...c, name: 'Renamed' }, categories, 3)).toEqual([])
    expect(categoryProblems({ ...c, code: 'ZZZ', scope: 'product' }, categories, 0)).toEqual([])
  })
  it('every seeded item points at a category of the right type, and codes lead item codes', () => {
    for (const i of ingredients) {
      const c = categories.find((x) => x.id === i.categoryId)!
      expect(c.scope).toBe('ingredient')
      expect(i.sku.startsWith(`${c.code}-`), `${i.sku} should start with ${c.code}`).toBe(true)
    }
    for (const p of finishedProducts) {
      const c = categories.find((x) => x.id === p.categoryId)!
      expect(c.scope).toBe('product')
      expect(p.sku.startsWith(`${c.code}-`), `${p.sku} should start with ${c.code}`).toBe(true)
    }
  })
})

describe('deriveCode', () => {
  it('uses the first three letters of the name', () => {
    expect(deriveCode('Proofers', [])).toBe('PRO')
    expect(deriveCode('Deck ovens', [])).toBe('DEC')
  })
  it('adds a letter when the code is taken', () => {
    expect(deriveCode('Mixers', ['MIX'])).toBe('MIXA')
    expect(deriveCode('Mixers', ['MIX', 'MIXA'])).toBe('MIXB')
  })
})
