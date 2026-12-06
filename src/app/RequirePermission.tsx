import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import type { Permission } from '../lib/permissions'
import { EmptyState, Loading } from '../components/ui'
import { useAuth } from './AuthContext'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  return user ? <>{children}</> : <Navigate to="/login" replace />
}
export function RequirePermission({ perm, children }: { perm: Permission; children: ReactNode }) {
  const { can } = useAuth()
  return can(perm) ? <>{children}</> : <EmptyState title="Restricted" hint="Your role doesn't have access to this page." />
}
