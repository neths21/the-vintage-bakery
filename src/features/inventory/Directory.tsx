import clsx from 'clsx'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, Input, Loading, PageHeader, Select, SubPage, Table } from '../../components/ui'
import { api } from '../../services'
import { categoryUsage } from '../../services/categories'
import type { Category, Supplier } from '../../types'
import { useCategories, useEquipment, useFinished, useIngredients, useSuppliers, useWrite } from '../hooks'

const SUP_KEYS = ['name', 'contact', 'phone', 'email', 'city'] as const

export function Suppliers() {
  const { data, isLoading } = useSuppliers()
  const { can } = useAuth()
  const nav = useNavigate()
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Procurement" title="Suppliers">
        {can('supplier:write') && <Link to="/suppliers/new"><Button><Plus size={16} /> Add supplier</Button></Link>}
      </PageHeader>
      <Card><Table head={['Supplier', 'Contact', 'Phone', 'Email', 'City']}>
        {data.map((s) => (
          <tr key={s.id} onClick={() => nav(`/suppliers/${s.id}`)} className="cursor-pointer hover:bg-peach/30">
            <td className="px-4 py-3 font-medium"><Link to={`/suppliers/${s.id}`} className="hover:underline">{s.name}</Link></td>
            <td className="px-4 py-3">{s.contact}</td><td className="px-4 py-3">{s.phone}</td>
            <td className="px-4 py-3">{s.email}</td><td className="px-4 py-3">{s.city}</td>
          </tr>
        ))}
      </Table></Card>
    </>
  )
}

export function SupplierForm() {
  const { id } = useParams()
  const { data } = useSuppliers()
  if (!data) return <Loading />
  const existing = id ? data.find((s) => s.id === id) : undefined
  if (id && !existing) return <SubPage title="Supplier not found" backTo="/suppliers" backLabel="Suppliers"><EmptyState title="This supplier does not exist" /></SubPage>
  return <SupplierFields key={id ?? 'new'} initial={existing} />
}

function SupplierFields({ initial }: { initial?: Supplier }) {
  const nav = useNavigate()
  const [f, setF] = useState<Partial<Supplier>>(initial ?? {})
  const save = useWrite(api.saveSupplier, () => nav('/suppliers'))
  return (
    <SubPage title={f.id ? f.name || 'Edit supplier' : 'Add supplier'} eyebrow="Procurement" backTo="/suppliers" backLabel="Suppliers" deletePath={f.id ? `/suppliers/${f.id}/delete` : undefined}>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        {SUP_KEYS.map((k) => <div key={k} className={k === 'name' ? 'sm:col-span-2' : ''}><Field label={k}><Input value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field></div>)}
        <div className="flex gap-3 pt-2">
          <Button disabled={!f.name || save.isPending} onClick={() => save.mutate({ name: '', contact: '', phone: '', email: '', city: '', ...f })}>Save</Button>
          <Button variant="ghost" onClick={() => nav('/suppliers')}>Cancel</Button>
        </div>
      </div>
    </SubPage>
  )
}

const SCOPE_LABELS: Record<Category['scope'], string> = { ingredient: 'Ingredients', product: 'Finished goods', equipment: 'Equipment' }
const SCOPE_HELP: Record<Category['scope'], string> = {
  ingredient: 'Raw materials and packaging you buy and keep in stock. Items get codes like ING-001.',
  product: 'Desserts and cookies you make and sell. The code prefix, for example TUB or COK, starts each product code.',
  equipment: 'Machines on the bakery floor. Every machine is coded MCH-001, MCH-002 and so on, whatever its type.',
}

export function Categories() {
  const { data, isLoading } = useCategories()
  const ings = useIngredients()
  const fin = useFinished()
  const eq = useEquipment()
  const { can } = useAuth()
  const nav = useNavigate()
  const [scope, setScope] = useState<Category['scope'] | 'all'>('all')
  if (isLoading || !data || !ings.data || !fin.data || !eq.data) return <Loading />
  const lists = { ingredients: ings.data, finished: fin.data, equipment: eq.data }
  const order = Object.keys(SCOPE_LABELS) as Category['scope'][]
  const shown = data.filter((c) => scope === 'all' || c.scope === scope).sort((a, b) => order.indexOf(a.scope) - order.indexOf(b.scope))
  return (
    <>
      <PageHeader eyebrow="Inventory" title="Categories">
        {can('inventory:write') && <Link to="/categories/new"><Button><Plus size={16} /> Add category</Button></Link>}
      </PageHeader>
      <div role="tablist" aria-label="Category type" className="mb-4 flex flex-wrap gap-2">
        {(['all', ...order] as const).map((s) => (
          <button key={s} role="tab" aria-selected={scope === s} onClick={() => setScope(s)}
            className={clsx('rounded-full border px-4 py-1.5 text-sm font-medium', scope === s ? 'border-choc bg-choc text-cream' : 'border-sand bg-cream-100 text-choc hover:bg-peach/50')}>
            {s === 'all' ? 'All' : SCOPE_LABELS[s]} <span className="opacity-70">{s === 'all' ? data.length : data.filter((c) => c.scope === s).length}</span>
          </button>
        ))}
      </div>
      <Card><Table head={['Code', 'Name', 'Type', 'Items', 'Description']}>
        {shown.map((c) => (
          <tr key={c.id} onClick={() => nav(`/categories/${c.id}`)} className="cursor-pointer hover:bg-peach/30">
            <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums">{c.scope === 'equipment' ? <span className="text-choc-500" title="Machines are coded MCH-001, MCH-002 and so on">MCH</span> : c.code}</td>
            <td className="px-4 py-3 font-medium"><Link to={`/categories/${c.id}`} className="hover:underline">{c.name}</Link></td>
            <td className="px-4 py-3"><Badge tone={c.scope === 'product' ? 'ok' : c.scope === 'equipment' ? 'warn' : 'neutral'}>{SCOPE_LABELS[c.scope]}</Badge></td>
            <td className="px-4 py-3 tabular-nums">{categoryUsage(c.id, lists)}</td>
            <td className="px-4 py-3 text-choc-500">{c.description}</td>
          </tr>
        ))}
      </Table></Card>
    </>
  )
}

export function CategoryForm() {
  const { id } = useParams()
  const { data } = useCategories()
  if (!data) return <Loading />
  const existing = id ? data.find((c) => c.id === id) : undefined
  if (id && !existing) return <SubPage title="Category not found" backTo="/categories" backLabel="Categories"><EmptyState title="This category does not exist" /></SubPage>
  return <CategoryFields key={id ?? 'new'} initial={existing} />
}

function CategoryFields({ initial }: { initial?: Category }) {
  const nav = useNavigate()
  const [f, setF] = useState<Partial<Category>>(initial ?? {})
  const save = useWrite(api.saveCategory, () => nav('/categories'))
  const ings = useIngredients()
  const fin = useFinished()
  const eq = useEquipment()
  const used = initial && ings.data && fin.data && eq.data ? categoryUsage(initial.id, { ingredients: ings.data, finished: fin.data, equipment: eq.data }) : 0
  const isMachine = f.scope === 'equipment'
  return (
    <SubPage title={f.id ? f.name || 'Edit category' : 'Add category'} eyebrow="Inventory" backTo="/categories" backLabel="Categories" deletePath={f.id ? `/categories/${f.id}/delete` : undefined}>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Type"><Select value={f.scope ?? 'ingredient'} disabled={used > 0} onChange={(e) => setF({ ...f, scope: e.target.value as Category['scope'] })}><option value="ingredient">Ingredients</option><option value="product">Finished goods</option><option value="equipment">Equipment</option></Select></Field>
          <p className="mt-1.5 text-xs text-choc-500">{SCOPE_HELP[f.scope ?? 'ingredient']}</p>
        </div>
        <Field label="Name"><Input value={f.name ?? ''} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        {isMachine ? <div /> : <Field label="Code"><Input value={f.code ?? ''} maxLength={4} placeholder="e.g. COK" disabled={used > 0} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} /></Field>}
        <Field label="Description"><Input value={f.description ?? ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        {used > 0 && <p className="text-xs text-choc-500 sm:col-span-2">{used} item{used === 1 ? ' is' : 's are'} filed here, so the code and type are locked. You can still rename it.</p>}
        {save.error && <p role="alert" className="text-sm text-velvet sm:col-span-2">{save.error.message}</p>}
        <div className="flex gap-3 pt-1 sm:col-span-2">
          <Button disabled={!f.name || (!isMachine && !f.code) || save.isPending} onClick={() => save.mutate({ name: '', description: '', code: '', scope: 'ingredient', ...f })}>Save</Button>
          <Button variant="ghost" onClick={() => nav('/categories')}>Cancel</Button>
        </div>
      </div>
    </SubPage>
  )
}
