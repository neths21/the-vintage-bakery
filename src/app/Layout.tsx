import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import {
  ArrowLeftRight, Bell, Boxes, ClipboardList, Cookie, LayoutDashboard, LogOut, Menu, Tags, Truck,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ROLE_LABELS, type Permission } from '../lib/permissions'
import { api } from '../services'
import { useAuth } from './AuthContext'

export function Logo({ big }: { big?: boolean }) {
  return (
    <div className="leading-none">
      <div className={clsx('font-script text-choc-700', big ? 'text-4xl' : 'text-2xl')}>The Vintage Bakery</div>
      <div className="eyebrow mt-1 text-[0.6rem]">Since 2024 · ERP</div>
    </div>
  )
}

const nav: { to: string; label: string; icon: typeof Boxes; perm?: Permission }[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inventory', label: 'Ingredients', icon: Boxes, perm: 'inventory:read' },
  { to: '/finished', label: 'Finished goods', icon: Cookie, perm: 'finished:read' },
  { to: '/movements', label: 'Stock movements', icon: ArrowLeftRight, perm: 'inventory:read' },
  { to: '/purchase-orders', label: 'Purchase orders', icon: ClipboardList, perm: 'po:write' },
  { to: '/suppliers', label: 'Suppliers', icon: Truck, perm: 'supplier:write' },
  { to: '/categories', label: 'Categories', icon: Tags, perm: 'inventory:write' },
]
const soon = ['Products & Recipes', 'Production', 'B2B Orders', 'Customers', 'Reports', 'Staff']

export default function Layout() {
  const { user, logout, can, allUsers, login } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const alerts = useQuery({ queryKey: ['alerts'], queryFn: api.listAlerts })
  const unread = alerts.data?.filter((a) => !a.read).length ?? 0

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className={clsx('fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto border-r border-sand bg-peach/50 p-5 transition-transform lg:static lg:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <Logo />
        <nav className="mt-8 space-y-1" aria-label="Main">
          {nav.filter((n) => !n.perm || can(n.perm)).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => clsx('flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium', isActive ? 'bg-choc text-cream' : 'text-choc hover:bg-peach')}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="eyebrow mb-2 mt-8">Coming soon</div>
        <ul className="space-y-1 text-sm text-choc-500">{soon.map((s) => <li key={s} className="px-3 py-1">{s}</li>)}</ul>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-ink/30 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-sand bg-cream/90 px-4 py-3 backdrop-blur lg:px-8">
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></button>
          <div className="flex-1" />
          <button onClick={() => navigate('/alerts')} aria-label={`Alerts, ${unread} unread`} className="relative rounded-full p-2 hover:bg-peach/60">
            <Bell size={20} />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-velvet px-1 text-[0.65rem] font-semibold text-white">{unread}</span>}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">Switch role</span>
            <select value={user!.id} onChange={(e) => login(e.target.value)} className="rounded-full border border-sand bg-white px-3 py-1.5 text-sm">
              {allUsers.map((u) => <option key={u.id} value={u.id}>{u.name} — {ROLE_LABELS[u.role]}</option>)}
            </select>
          </label>
          <button onClick={() => { logout(); navigate('/login') }} aria-label="Sign out" className="rounded-full p-2 hover:bg-peach/60"><LogOut size={18} /></button>
        </header>
        <main className="p-4 lg:p-8"><Outlet /></main>
        <footer className="px-8 pb-8 text-center text-xs text-choc-500">Good people. Good bakes. Great things ahead.</footer>
      </div>
    </div>
  )
}
