import { describe, expect, it } from 'vitest'
import { ROLE_PERMISSIONS, can, type Permission } from './permissions'

const roles = Object.keys(ROLE_PERMISSIONS) as (keyof typeof ROLE_PERMISSIONS)[]

describe('permission map', () => {
  it('owner holds every permission any role holds', () => {
    const all = new Set(roles.flatMap((r) => ROLE_PERMISSIONS[r]))
    for (const p of all) expect(can('owner', p)).toBe(true)
  })
  it('hides cost data from kitchen, sales and viewer', () => {
    for (const r of ['kitchen', 'sales', 'viewer'] as const) expect(can(r, 'cost:view')).toBe(false)
  })
  it('shows prices and order values only to owner, store and sales', () => {
    for (const r of ['owner', 'store', 'sales'] as const) expect(can(r, 'price:view')).toBe(true)
    for (const r of ['kitchen', 'viewer'] as const) expect(can(r, 'price:view')).toBe(false)
  })
  it('lets kitchen log equipment repairs without editing machines', () => {
    expect(can('kitchen', 'maintenance:log')).toBe(true)
    expect(can('kitchen', 'equipment:write')).toBe(false)
    expect(can('viewer', 'maintenance:log')).toBe(false)
  })
  it('read-only roles cannot write anything', () => {
    const writes = (p: Permission) => /:(write|receive|manage)$/.test(p)
    for (const p of ROLE_PERMISSIONS.viewer) expect(writes(p), `viewer has ${p}`).toBe(false)
  })
  it('kitchen cannot touch orders, customers, staff or reports', () => {
    for (const p of ['order:write', 'customer:write', 'staff:manage', 'report:view'] as const) expect(can('kitchen', p)).toBe(false)
  })
  it('sales cannot change stock, production or recipes', () => {
    for (const p of ['inventory:write', 'movement:write', 'production:write', 'recipe:write', 'po:write'] as const) expect(can('sales', p)).toBe(false)
  })
})
