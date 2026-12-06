import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import { Button, Card, Field, Input, Loading, Modal, PageHeader, Table } from '../../components/ui'
import { api } from '../../services'
import type { Category, Supplier } from '../../types'
import { useCategories, useSuppliers, useWrite } from '../hooks'

export function Suppliers() {
  const { data, isLoading } = useSuppliers()
  const { can } = useAuth()
  const [f, setF] = useState<Partial<Supplier> | null>(null)
  const save = useWrite(api.saveSupplier, () => setF(null))
  if (isLoading || !data) return <Loading />
  const keys = ['name', 'contact', 'phone', 'email', 'city'] as const
  return (
    <>
      <PageHeader eyebrow="Procurement" title="Suppliers">
        {can('supplier:write') && <Button onClick={() => setF({})}><Plus size={16} /> Add supplier</Button>}
      </PageHeader>
      <Card><Table head={['Supplier', 'Contact', 'Phone', 'Email', 'City', '']}>
        {data.map((s) => (
          <tr key={s.id}><td className="px-4 py-3 font-medium">{s.name}</td><td className="px-4 py-3">{s.contact}</td>
            <td className="px-4 py-3">{s.phone}</td><td className="px-4 py-3">{s.email}</td><td className="px-4 py-3">{s.city}</td>
            <td className="px-4 py-3 text-right">{can('supplier:write') && <Button variant="ghost" onClick={() => setF(s)}>Edit</Button>}</td></tr>
        ))}
      </Table></Card>
      {f && (
        <Modal open title={f.id ? 'Edit supplier' : 'Add supplier'} onClose={() => setF(null)}>
          <div className="space-y-3">
            {keys.map((k) => <Field key={k} label={k}><Input value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
            <Button disabled={!f.name || save.isPending} onClick={() => save.mutate({ name: '', contact: '', phone: '', email: '', city: '', ...f })}>Save</Button>
          </div>
        </Modal>
      )}
    </>
  )
}

export function Categories() {
  const { data, isLoading } = useCategories()
  const { can } = useAuth()
  const [f, setF] = useState<Partial<Category> | null>(null)
  const save = useWrite(api.saveCategory, () => setF(null))
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Inventory" title="Categories">
        {can('inventory:write') && <Button onClick={() => setF({})}><Plus size={16} /> Add category</Button>}
      </PageHeader>
      <Card><Table head={['Name', 'Description', '']}>
        {data.map((c) => (
          <tr key={c.id}><td className="px-4 py-3 font-medium">{c.name}</td><td className="px-4 py-3 text-choc-500">{c.description}</td>
            <td className="px-4 py-3 text-right">{can('inventory:write') && <Button variant="ghost" onClick={() => setF(c)}>Edit</Button>}</td></tr>
        ))}
      </Table></Card>
      {f && (
        <Modal open title={f.id ? 'Edit category' : 'Add category'} onClose={() => setF(null)}>
          <div className="space-y-3">
            <Field label="Name"><Input value={f.name ?? ''} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Description"><Input value={f.description ?? ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <Button disabled={!f.name || save.isPending} onClick={() => save.mutate({ name: '', description: '', ...f })}>Save</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
