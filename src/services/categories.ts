// Pure category rules, shared by the mock adapter and the screens. Unit-tested.
import type { Category } from '../types'

interface HasCategory { categoryId: string }

/** How many ingredients, finished goods and machines are filed under a category. */
export const categoryUsage = (categoryId: string, lists: { ingredients: HasCategory[]; finished: HasCategory[]; equipment: HasCategory[] }) =>
  [...lists.ingredients, ...lists.finished, ...lists.equipment].filter((x) => x.categoryId === categoryId).length

/** Reasons a category edit is not allowed. Empty means it is fine. */
export function categoryProblems(next: Pick<Category, 'id' | 'name' | 'code' | 'scope'>, all: Category[], usage: number): string[] {
  const out: string[] = []
  const prev = all.find((c) => c.id === next.id)
  if (all.some((c) => c.id !== next.id && c.code === next.code)) out.push(`The code ${next.code} is already used by another category`)
  if (all.some((c) => c.id !== next.id && c.scope === next.scope && c.name.trim().toLowerCase() === next.name.trim().toLowerCase())) out.push('A category with this name already exists for the same type')
  if (prev && usage > 0 && prev.scope !== next.scope) out.push(`${usage} item${usage === 1 ? ' is' : 's are'} filed here, so its type cannot change`)
  if (prev && usage > 0 && prev.code !== next.code) out.push(`${usage} item${usage === 1 ? ' is' : 's are'} filed here, so its code cannot change`)
  return out
}

/** Short code for a machine type, taken from its name: Ovens gives OVE, then OVEA, OVEB if that is taken. */
export function deriveCode(name: string, taken: string[]): string {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, '')
  const base = (letters + 'XXX').slice(0, 3)
  if (!taken.includes(base)) return base
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') if (!taken.includes(base + c)) return base + c
  throw new Error('Could not make a unique code, rename the type')
}
