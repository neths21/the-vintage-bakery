// Pure equipment logic: shared by the mock adapter and unit-tested.
import { addDays, formatISO, parseISO } from 'date-fns'
import { daysUntil } from '../lib/format'
import type { Equipment, MaintenanceLog } from '../types'

export const SERVICE_SOON_DAYS = 7
export type ServiceState = 'ok' | 'soon' | 'overdue'

/** The date the next service is due: last service plus the service interval. */
export const nextServiceDue = (e: Pick<Equipment, 'lastServiceAt' | 'serviceEveryDays'>) =>
  formatISO(addDays(parseISO(e.lastServiceAt), e.serviceEveryDays), { representation: 'date' })

/** Days until the next service. Negative means overdue. */
export const serviceDaysLeft = (e: Pick<Equipment, 'lastServiceAt' | 'serviceEveryDays'>, now = new Date()) =>
  daysUntil(nextServiceDue(e), now)

export const serviceState = (e: Pick<Equipment, 'lastServiceAt' | 'serviceEveryDays'>, now = new Date()): ServiceState => {
  const left = serviceDaysLeft(e, now)
  return left < 0 ? 'overdue' : left <= SERVICE_SOON_DAYS ? 'soon' : 'ok'
}

/** Machines whose service is due soon or overdue, most overdue first. Machines out of service are not chased. */
export const serviceDue = (list: Equipment[], now = new Date()) =>
  list
    .filter((e) => e.status !== 'out_of_service' && serviceState(e, now) !== 'ok')
    .sort((a, b) => serviceDaysLeft(a, now) - serviceDaysLeft(b, now))

export const maintenanceSpend = (logs: MaintenanceLog[], equipmentId?: string) =>
  logs.filter((l) => !equipmentId || l.equipmentId === equipmentId).reduce((s, l) => s + l.cost, 0)
