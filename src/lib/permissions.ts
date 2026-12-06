import type { Role } from '../types'

export type Permission =
  | 'inventory:read' | 'inventory:write' | 'movement:write'
  | 'po:write' | 'po:receive' | 'supplier:write' | 'cost:view'
  | 'finished:read' | 'settings:manage'

const ALL: Permission[] = [
  'inventory:read', 'inventory:write', 'movement:write', 'po:write', 'po:receive',
  'supplier:write', 'cost:view', 'finished:read', 'settings:manage',
]

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: ALL,
  store: ['inventory:read', 'inventory:write', 'movement:write', 'po:write', 'po:receive', 'supplier:write', 'cost:view', 'finished:read'],
  kitchen: ['inventory:read', 'movement:write', 'finished:read'],
  sales: ['inventory:read', 'finished:read'],
  viewer: ['inventory:read', 'finished:read'],
}

export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Owner / Admin', store: 'Store Manager', kitchen: 'Production / Kitchen',
  sales: 'Sales & Accounts', viewer: 'Viewer',
}

export const can = (role: Role, p: Permission) => ROLE_PERMISSIONS[role].includes(p)
