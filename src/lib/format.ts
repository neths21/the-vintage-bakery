import { differenceInCalendarDays, format, parseISO } from 'date-fns'

export const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
export const num = (n: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)
export const day = (iso: string) => format(parseISO(iso), 'd MMM yyyy')
export const daysUntil = (iso: string, now = new Date()) => differenceInCalendarDays(parseISO(iso), now)
export const inrCompact = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 }).format(n)
