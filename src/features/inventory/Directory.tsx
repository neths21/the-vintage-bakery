import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Button, Card, EmptyState, Field, Input, Loading, PageHeader, SubPage, Table } from '../../components/ui'
import { api } from '../../services'
import type { Category, Supplier } from '../../types'
import { useCategories, useSuppliers, useWrite } from '../hooks'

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
    <SubPage title={f.id ? f.name || 'Edit supplier' : 'Add supplier'} eyebrow="Procurement" backTo="/suppliers" backLabel="Suppliers">
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        {SUP_KEYS.map((k) => <div key={k} className={k === 'name' ? 'sm:col-span-2' : ''}><Field label={k}><Input value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field></div>)}
        <div className="flex gap-3 pt-1 sm:col-span-2">
          <Button disabled={!f.name || save.isPending} onClick={() => save.mutate({ name: '', contact: '', phone: '', email: '', city: '', ...f })}>Save</Button>
          <Button variant="ghost" onClick={() => nav('/suppliers')}>Cancel</Button>
        </div>
      </div>
    </SubPage>
  )
}

export function Categories() {
  const { data, isLoading } = useCategories()
  const { can } = useAuth()
  const nav = useNavigate()
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Inventory" title="Categories">
        {can('inventory:write') && <Link to="/categories/new"><Button><Plus size={16} /> Add category</Button></Link>}
      </PageHeader>
      <Card><Table head={['Name', 'Description']}>
        {data.map((c) => (
          <tr key={c.id} onClick={() => nav(`/categories/${c.id}`)} className="cursor-pointer hover:bg-peach/30">
            <td className="px-4 py-3 font-medium"><Link to={`/categories/${c.id}`} className="hover:underline">{c.name}</Link></td>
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
  return (
    <SubPage title={f.id ? f.name || 'Edit category' : 'Add category'} eyebrow="Inventory" backTo="/categories" backLabel="Categories">
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Name"><Input value={f.name ?? ''} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Description"><Input value={f.description ?? ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="flex gap-3 pt-1 sm:col-span-2">
          <Button disabled={!f.name || save.isPending} onClick={() => save.mutate({ name: '', description: '', ...f })}>Save</Button>
          <Button variant="ghost" onClick={() => nav('/categories')}>Cancel</Button>
        </div>
      </div>
    </SubPage>
  )
}
