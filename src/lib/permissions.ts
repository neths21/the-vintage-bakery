import type { Role } from '../types'

export type Permission =
  | 'inventory:read' | 'inventory:write' | 'movement:write'
  | 'po:write' | 'po:receive' | 'supplier:write' | 'cost:view'
  | 'finished:read' | 'recipe:read' | 'recipe:write' | 'production:read' | 'production:write' | 'order:read' | 'order:write' | 'customer:write' | 'settings:manage'

const ALL: Permission[] = [
  'inventory:read', 'inventory:write', 'movement:write', 'po:write', 'po:receive',
  'supplier:write', 'cost:view', 'finished:read', 'recipe:read', 'recipe:write', 'production:read', 'production:write', 'order:read', 'order:write', 'customer:write', 'settings:manage',
]

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: ALL,
  store: ['inventory:read', 'inventory:write', 'movement:write', 'po:write', 'po:receive', 'supplier:write', 'cost:view', 'finished:read', 'recipe:read', 'recipe:write', 'production:read', 'production:write', 'order:read', 'order:write'],
  kitchen: ['inventory:read', 'movement:write', 'finished:read', 'recipe:read', 'production:read', 'production:write', 'order:read'],
  sales: ['inventory:read', 'finished:read', 'recipe:read', 'order:read', 'order:write', 'customer:write'],
  viewer: ['inventory:read', 'finished:read', 'recipe:read', 'production:read', 'order:read'],
}

export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Owner / Admin', store: 'Store Manager', kitchen: 'Production / Kitchen',
  sales: 'Sales & Accounts', viewer: 'Viewer',
}

export const can = (role: Role, p: Permission) => ROLE_PERMISSIONS[role].includes(p)
