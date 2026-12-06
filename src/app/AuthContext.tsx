import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { can, type Permission } from '../lib/permissions'
import { users } from '../services/mockAdapter'
import type { User } from '../types'

interface Auth { user: User | null; login(id: string): void; logout(): void; can(p: Permission): boolean; allUsers: User[] }
const Ctx = createContext<Auth | null>(null)
const KEY = 'vb-erp-user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => users.find((u) => u.id === localStorage.getItem(KEY)) ?? null)
  const value = useMemo<Auth>(() => ({
    user, allUsers: users,
    login: (id) => { localStorage.setItem(KEY, id); setUser(users.find((u) => u.id === id) ?? null) },
    logout: () => { localStorage.removeItem(KEY); setUser(null) },
    can: (p) => (user ? can(user.role, p) : false),
  }), [user])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth outside AuthProvider')
  return c
}
