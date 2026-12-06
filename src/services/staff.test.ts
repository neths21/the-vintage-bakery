import { describe, expect, it } from 'vitest'
import { ROLE_PERMISSIONS } from '../lib/permissions'
import { users } from '../mocks/seed'
import { hasActiveOwner } from './staff'

describe('staff rules', () => {
  it('needs an active owner', () => {
    expect(hasActiveOwner(users)).toBe(true)
    expect(hasActiveOwner(users.map((u) => (u.role === 'owner' ? { ...u, active: false } : u)))).toBe(false)
    expect(hasActiveOwner(users.map((u) => (u.role === 'owner' ? { ...u, role: 'viewer' as const } : u)))).toBe(false)
  })
  it('only owners can manage staff', () => {
    for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) expect(perms.includes('staff:manage')).toBe(role === 'owner')
  })
})
