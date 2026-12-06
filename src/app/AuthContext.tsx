import { useQuery } from '@tanstack/react-query'
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { can, type Permission } from '../lib/permissions'
import { api } from '../services'
import type { User } from '../types'

interface Auth { user: User | null; loading: boolean; login(id: string): void; logout(): void; can(p: Permission): boolean; allUsers: User[] }
const Ctx = createContext<Auth | null>(null)
const KEY = 'vb-erp-user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(() => localStorage.getItem(KEY))
  const { data, isLoading } = useQuery({ queryKey: ['users'], queryFn: api.listUsers })
  const value = useMemo<Auth>(() => {
    const allUsers = (data ?? []).filter((u) => u.active)
    const user = allUsers.find((u) => u.id === userId) ?? null
    return {
      user, allUsers, loading: isLoading,
      login: (id) => { localStorage.setItem(KEY, id); setUserId(id) },
      logout: () => { localStorage.removeItem(KEY); setUserId(null) },
      can: (p) => (user ? can(user.role, p) : false),
    }
  }, [data, isLoading, userId])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth outside AuthProvider')
  return c
}
