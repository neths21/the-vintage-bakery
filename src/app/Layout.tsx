import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Bell, BarChart3, BookOpen, Boxes, Factory, ShoppingBag, Users, ChevronDown, ChevronRight, LayoutDashboard, LogOut, Menu, Truck, UserRound, Wrench, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Breadcrumb } from '../components/ui'
import { ROLE_LABELS, type Permission } from '../lib/permissions'
import { api } from '../services'
import { serviceDue } from '../services/equipment'
import { useAuth } from './AuthContext'
import { useBreadcrumbs } from './breadcrumbs'

export function Logo({ big }: { big?: boolean }) {
  return (
    <div className="leading-none">
      <div className={clsx('font-script text-choc-700', big ? 'text-4xl' : 'text-2xl')}>The Vintage Bakery</div>
      <div className="eyebrow mt-1 text-[0.6rem]">Since 2024 · ERP</div>
    </div>
  )
}

interface Leaf { to: string; label: string; perm?: Permission }
interface Group { id: string; label: string; icon: LucideIcon; to?: string; leaves?: Leaf[] }

const MENU: Group[] = [
  { id: 'dash', label: 'Dashboard', icon: LayoutDashboard, to: '/' },
  { id: 'inv', label: 'Inventory', icon: Boxes, leaves: [
    { to: '/inventory', label: 'Ingredients', perm: 'inventory:read' },
    { to: '/finished', label: 'Finished goods', perm: 'finished:read' },
    { to: '/movements', label: 'Stock movements', perm: 'inventory:read' },
    { to: '/categories', label: 'Categories', perm: 'inventory:write' },
  ] },
  { id: 'rec', label: 'Products & Recipes', icon: BookOpen, leaves: [
    { to: '/recipes', label: 'Recipes', perm: 'recipe:read' },
  ] },
  { id: 'prod', label: 'Production', icon: Factory, leaves: [
    { to: '/production', label: 'Production runs', perm: 'production:read' },
  ] },
  { id: 'eq', label: 'Equipment', icon: Wrench, leaves: [
    { to: '/equipment', label: 'All equipment', perm: 'equipment:read' },
  ] },
  { id: 'b2b', label: 'B2B Orders', icon: ShoppingBag, leaves: [
    { to: '/orders', label: 'Orders', perm: 'order:read' },
    { to: '/customers', label: 'Customers', perm: 'order:read' },
  ] },
  { id: 'rep', label: 'Reports', icon: BarChart3, leaves: [
    { to: '/reports', label: 'Overview', perm: 'report:view' },
  ] },
  { id: 'staff', label: 'Staff', icon: Users, leaves: [
    { to: '/staff', label: 'Team and access', perm: 'staff:manage' },
  ] },
  { id: 'proc', label: 'Procurement', icon: Truck, leaves: [
    { to: '/purchase-orders', label: 'Purchase orders', perm: 'po:write' },
    { to: '/suppliers', label: 'Suppliers', perm: 'supplier:write' },
  ] },
]

export default function Layout() {
  const { user, logout, can, allUsers, login } = useAuth()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const crumbs = useBreadcrumbs(pathname)
  const alerts = useQuery({ queryKey: ['alerts'], queryFn: api.listAlerts })
  const machines = useQuery({ queryKey: ['equipment'], queryFn: api.listEquipment, enabled: can('equipment:read') })
  const unread = (alerts.data?.filter((a) => !a.read).length ?? 0) + (machines.data ? serviceDue(machines.data).length : 0)

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className={clsx('fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto border-r border-sand bg-peach/50 p-5 transition-transform lg:static lg:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <Logo />
        <nav className="mt-8 space-y-1" aria-label="Main">
          {MENU.map((g) => {
            const Icon = g.icon
            if (!g.leaves) {
              return (
                <NavLink key={g.id} to={g.to!} end onClick={() => setOpen(false)}
                  className={({ isActive }) => clsx('flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium', isActive ? 'bg-choc text-cream' : 'text-choc hover:bg-peach')}>
                  <Icon size={18} /> {g.label}
                </NavLink>
              )
            }
            const leaves = g.leaves.filter((l) => !l.perm || can(l.perm))
            if (leaves.length === 0) return null
            const inGroup = leaves.some((l) => pathname.startsWith(l.to))
            if (leaves.length === 1) {
              return (
                <NavLink key={g.id} to={leaves[0].to} onClick={() => setOpen(false)}
                  className={({ isActive }) => clsx('flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium', isActive ? 'bg-choc text-cream' : 'text-choc hover:bg-peach')}>
                  <Icon size={18} /> {g.label}
                </NavLink>
              )
            }
            const isOpen = expanded[g.id] ?? inGroup
            return (
              <div key={g.id}>
                <button onClick={() => setExpanded({ ...expanded, [g.id]: !isOpen })} aria-expanded={isOpen}
                  className={clsx('flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium hover:bg-peach', inGroup ? 'text-velvet' : 'text-choc')}>
                  <span className="flex items-center gap-3"><Icon size={18} /> {g.label}</span>
                  {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {isOpen && (
                  <div className="ml-6 mt-0.5 space-y-0.5 border-l border-sand pl-3">
                    {leaves.map((l) => (
                      <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)}
                        className={({ isActive }) => clsx('block rounded-lg px-3 py-1.5 text-xs font-medium', isActive ? 'bg-choc text-cream' : 'text-choc-500 hover:bg-peach')}>
                        {l.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-ink/30 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-sand bg-cream/90 px-4 py-3 backdrop-blur lg:px-8">
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></button>
          <div className="min-w-0 flex-1 max-sm:invisible"><Breadcrumb items={crumbs} /></div>
          <button onClick={() => navigate('/alerts')} aria-label={`Alerts, ${unread} unread`} className="relative rounded-full p-2 hover:bg-peach/60">
            <Bell size={20} />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-velvet px-1 text-[0.65rem] font-semibold text-white">{unread}</span>}
          </button>
          <label className="flex items-center gap-2 rounded-full border border-sand bg-white py-1 pl-1 pr-3 text-sm">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-choc text-cream" aria-hidden><UserRound size={16} /></span>
            <span className="sr-only">Switch user</span>
            <select value={user!.id} onChange={(e) => login(e.target.value)} className="max-w-[8.5rem] bg-transparent py-0.5 text-sm focus:outline-none sm:max-w-none">
              {allUsers.map((u) => <option key={u.id} value={u.id}>{u.name.replace(/ \(.*\)$/, '')} · {ROLE_LABELS[u.role]}</option>)}
            </select>
          </label>
          <button onClick={() => { logout(); navigate('/login') }} aria-label="Sign out" className="rounded-full p-2 hover:bg-peach/60"><LogOut size={18} /></button>
        </header>
        <main className="flex-1 p-4 lg:p-8"><Outlet /></main>
        <footer className="mt-8 border-t border-sand/70 px-8 py-5 text-center text-xs text-choc-500">Good people. Good bakes. Great things ahead.</footer>
      </div>
    </div>
  )
}
