import { describe, expect, it } from 'vitest'
import { maintenanceSpend, nextServiceDue, serviceDaysLeft, serviceDue, serviceState } from './equipment'
import type { Equipment, MaintenanceLog } from '../types'

const now = new Date('2026-12-06T10:00:00')
const machine = (id: string, lastServiceAt: string, serviceEveryDays: number, status: Equipment['status'] = 'running'): Equipment => ({
  id, code: `MCH-${id}`, name: id, categoryId: 'c9', location: 'Kitchen', status, supplierId: '', purchasedAt: '2025-01-01', purchaseCost: 1000, serviceEveryDays, lastServiceAt,
})

describe('equipment service schedule', () => {
  it('adds the interval to the last service date', () => {
    expect(nextServiceDue({ lastServiceAt: '2026-11-01', serviceEveryDays: 30 })).toBe('2026-12-01')
  })
  it('classifies ok, soon and overdue', () => {
    expect(serviceState(machine('a', '2026-11-30', 30), now)).toBe('ok')
    expect(serviceState(machine('b', '2026-11-10', 30), now)).toBe('soon')
    expect(serviceDaysLeft(machine('b', '2026-11-10', 30), now)).toBe(4)
    expect(serviceState(machine('c', '2026-10-01', 30), now)).toBe('overdue')
  })
  it('lists due machines most overdue first and skips machines out of service', () => {
    const list = [machine('ok', '2026-12-01', 90), machine('soon', '2026-11-10', 30), machine('late', '2026-09-01', 30), machine('off', '2026-01-01', 30, 'out_of_service')]
    expect(serviceDue(list, now).map((e) => e.id)).toEqual(['late', 'soon'])
  })
  it('totals maintenance spend, for one machine or all', () => {
    const logs: MaintenanceLog[] = [
      { id: '1', equipmentId: 'a', kind: 'service', at: '2026-01-01', cost: 500, note: '', by: 'x' },
      { id: '2', equipmentId: 'a', kind: 'repair', at: '2026-02-01', cost: 1500, note: '', by: 'x' },
      { id: '3', equipmentId: 'b', kind: 'service', at: '2026-03-01', cost: 200, note: '', by: 'x' },
    ]
    expect(maintenanceSpend(logs, 'a')).toBe(2000)
    expect(maintenanceSpend(logs)).toBe(2200)
  })
})
