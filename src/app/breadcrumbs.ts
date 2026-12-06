import { useQuery } from '@tanstack/react-query'
import { day } from '../lib/format'
import { api } from '../services'

export interface Crumb { label: string; to?: string }

/** Breadcrumbs from the URL. Names for ids come from the cached lists. */
export function useBreadcrumbs(pathname: string): Crumb[] {
  const ings = useQuery({ queryKey: ['ingredients'], queryFn: api.listIngredients }).data
  const pos = useQuery({ queryKey: ['pos'], queryFn: api.listPurchaseOrders }).data
  const sups = useQuery({ queryKey: ['suppliers'], queryFn: api.listSuppliers }).data
  const recs = useQuery({ queryKey: ['recipes'], queryFn: api.listRecipes }).data
  const fin = useQuery({ queryKey: ['finished'], queryFn: api.listFinishedProducts }).data
  const runs = useQuery({ queryKey: ['production'], queryFn: api.listProductionRuns }).data
  const orders = useQuery({ queryKey: ['orders'], queryFn: api.listOrders }).data
  const custs = useQuery({ queryKey: ['customers'], queryFn: api.listCustomers }).data
  const team = useQuery({ queryKey: ['users'], queryFn: api.listUsers }).data
  const cats = useQuery({ queryKey: ['categories'], queryFn: api.listCategories }).data
  const machines = useQuery({ queryKey: ['equipment'], queryFn: api.listEquipment }).data
  const moves = useQuery({ queryKey: ['movements'], queryFn: api.listMovements }).data

  const [section, id, action] = pathname.split('/').filter(Boolean)
  if (!section) return [{ label: 'Dashboard' }]
  if (section === 'alerts') return [{ label: 'Alerts' }]

  const defs: Record<string, { group: string; groupTo: string; list: string; single: string; name?: (id: string) => string | undefined; editsDirectly?: boolean }> = {
    inventory: { group: 'Inventory', groupTo: '/inventory', list: 'Ingredients', single: 'Add item', name: (x) => ings?.find((i) => i.id === x)?.name },
    finished: { group: 'Inventory', groupTo: '/inventory', list: 'Finished goods', single: '', name: (x) => fin?.find((f) => f.id === x)?.name },
    movements: { group: 'Inventory', groupTo: '/inventory', list: 'Stock movements', single: 'Record stock movement', name: (x) => { const m = moves?.find((v) => v.id === x); return m ? `${day(m.at)} · ${ings?.find((i) => i.id === m.ingredientId)?.name ?? 'Item'}` : undefined } },
    categories: { group: 'Inventory', groupTo: '/inventory', list: 'Categories', single: 'Add category', name: (x) => cats?.find((c) => c.id === x)?.name, editsDirectly: true },
    recipes: { group: 'Products & Recipes', groupTo: '/recipes', list: 'Recipes', single: 'Add recipe', name: (x) => fin?.find((f) => f.id === recs?.find((r) => r.id === x)?.productId)?.name },
    production: { group: 'Production', groupTo: '/production', list: 'Production runs', single: 'Plan a run', name: (x) => runs?.find((r) => r.id === x)?.number },
    orders: { group: 'B2B Orders', groupTo: '/orders', list: 'Orders', single: 'New order', name: (x) => orders?.find((o) => o.id === x)?.number },
    customers: { group: 'B2B Orders', groupTo: '/orders', list: 'Customers', single: 'Add customer', name: (x) => custs?.find((c) => c.id === x)?.name, editsDirectly: true },
    equipment: { group: 'Equipment', groupTo: '/equipment', list: 'All equipment', single: 'Add equipment', name: (x) => machines?.find((m) => m.id === x)?.name },
    reports: { group: 'Reports', groupTo: '/reports', list: 'Overview', single: '' },
    staff: { group: 'Staff', groupTo: '/staff', list: 'Team and access', single: 'Add staff', name: (x) => team?.find((u) => u.id === x)?.name, editsDirectly: true },
    'purchase-orders': { group: 'Procurement', groupTo: '/purchase-orders', list: 'Purchase orders', single: 'New purchase order', name: (x) => pos?.find((p) => p.id === x)?.number },
    suppliers: { group: 'Procurement', groupTo: '/purchase-orders', list: 'Suppliers', single: 'Add supplier', name: (x) => sups?.find((s) => s.id === x)?.name, editsDirectly: true },
  }
  const d = defs[section]
  if (!d) return [{ label: 'Dashboard', to: '/' }]

  const listTo = `/${section}`
  const out: Crumb[] = [{ label: d.group, to: d.groupTo }]
  if (!id) return [...out, { label: d.list }]
  out.push({ label: d.list, to: listTo })
  if (id === 'new') return [...out, { label: d.single }]
  const name = d.name?.(id) ?? 'Details'
  if (action === 'delete') return [...out, { label: name, to: `${listTo}/${id}` }, { label: 'Delete' }]
  if (d.editsDirectly) return [...out, { label: name }, { label: 'Edit' }]
  if (action === 'maintenance') return [...out, { label: name, to: `${listTo}/${id}` }, { label: 'Log maintenance' }]
  if (action === 'edit') return [...out, { label: name, to: `${listTo}/${id}` }, { label: 'Edit' }]
  return [...out, { label: name }]
}
