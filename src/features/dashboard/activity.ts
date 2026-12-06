import { differenceInCalendarDays, format, parseISO, startOfDay, subDays } from 'date-fns'
import { num } from '../../lib/format'
import type { Ingredient, StockMovement } from '../../types'

export type Range = 7 | 30 | 90
export const RANGES: Range[] = [7, 30, 90]

export interface Bucket {
  key: string
  label: string // x axis
  title: string // tooltip heading with the real dates
  inCount: number; outCount: number
  inValue: number; outValue: number // rupees, |qty| x unit cost
  inLines: string[]; outLines: string[] // "+60 kg Unsalted butter"
}

/**
 * Groups real ledger movements into buckets: one per day for 7 and 30 days, one per week for 90 days.
 * Nothing is invented, so a window with no movements gives all-zero buckets and `total` of 0.
 */
export function buildActivity(moves: StockMovement[], ings: Ingredient[], range: Range, now = new Date()) {
  const today = startOfDay(now)
  const size = range === 90 ? 7 : 1
  const count = Math.ceil(range / size)
  const windowStart = subDays(today, range - 1)

  const buckets: Bucket[] = Array.from({ length: count }, (_, k) => {
    const idx = count - 1 - k // oldest first
    const end = subDays(today, idx * size)
    const start = size === 1 ? end : (subDays(end, size - 1) < windowStart ? windowStart : subDays(end, size - 1))
    return {
      key: format(start, 'yyyy-MM-dd'),
      label: format(start, 'd MMM'),
      title: size === 1 ? format(end, 'EEE, d MMM yyyy') : `${format(start, 'd MMM')} to ${format(end, 'd MMM yyyy')}`,
      inCount: 0, outCount: 0, inValue: 0, outValue: 0, inLines: [], outLines: [],
    }
  })

  let total = 0
  for (const m of moves) {
    const diff = differenceInCalendarDays(today, parseISO(m.at))
    if (diff < 0 || diff > range - 1) continue
    const b = buckets[count - 1 - Math.floor(diff / size)]
    const ing = ings.find((i) => i.id === m.ingredientId)
    const line = `${m.qty > 0 ? '+' : ''}${num(m.qty)} ${ing?.unit ?? ''} ${ing?.name ?? 'Unknown item'}`.replace('  ', ' ')
    const value = Math.abs(m.qty) * m.unitCost
    total += 1
    if (m.qty > 0) { b.inCount += 1; b.inValue += value; b.inLines.push(line) }
    else { b.outCount += 1; b.outValue += value; b.outLines.push(line) }
  }
  return { buckets, total }
}

