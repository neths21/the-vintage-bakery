import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Button, Card, EmptyState, Field, Input, Loading, PageHeader, SubPage, Table } from '../../components/ui'
import { api } from '../../services'
import type { Customer } from '../../types'
import { useCustomers, useWrite } from '../hooks'

const TEXT_KEYS = ['name', 'contact', 'phone', 'email', 'city'] as const

export default function Customers() {
  const { data, isLoading, isError } = useCustomers()
  const { can } = useAuth()
  const nav = useNavigate()
  if (isError) return <p role="alert" className="p-10 text-center text-sm text-velvet">Could not load customers. Please retry.</p>
  if (isLoading || !data) return <Loading />
  const canEdit = can('customer:write')
  return (
    <>
      <PageHeader eyebrow="B2B Orders" title="Customers">
        {canEdit && <Link to="/customers/new"><Button><Plus size={16} /> Add customer</Button></Link>}
      </PageHeader>
      <Card>
        {data.length === 0 ? <EmptyState title="No customers yet" hint="Add the cafes and restaurants you supply." /> : (
          <Table head={['Customer', 'Contact', 'Phone', 'City', 'Credit']}>
            {data.map((c) => (
              <tr key={c.id} onClick={canEdit ? () => nav(`/customers/${c.id}`) : undefined} className={canEdit ? 'cursor-pointer hover:bg-peach/30' : undefined}>
                <td className="px-4 py-3 font-medium">{canEdit ? <Link to={`/customers/${c.id}`} className="hover:underline">{c.name}</Link> : c.name}</td>
                <td className="px-4 py-3">{c.contact}</td><td className="px-4 py-3">{c.phone}</td>
                <td className="px-4 py-3">{c.city}</td><td className="px-4 py-3 tabular-nums">{c.creditDays} days</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

export function CustomerForm() {
  const { id } = useParams()
  const { data } = useCustomers()
  if (!data) return <Loading />
  const existing = id ? data.find((c) => c.id === id) : undefined
  if (id && !existing) return <SubPage title="Customer not found" backTo="/customers" backLabel="Customers"><EmptyState title="This customer does not exist" /></SubPage>
  return <CustomerFields key={id ?? 'new'} initial={existing} />
}

function CustomerFields({ initial }: { initial?: Customer }) {
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', contact: '', phone: '', email: '', city: '', ...initial, creditDays: String(initial?.creditDays ?? 15) })
  const [serverErr, setServerErr] = useState('')
  const save = useWrite(api.saveCustomer, () => nav('/customers'))
  const days = Number(f.creditDays)
  const invalid = !f.name.trim() || !Number.isInteger(days) || days < 0
  return (
    <SubPage title={initial ? initial.name : 'Add customer'} eyebrow="B2B Orders" backTo="/customers" backLabel="Customers" deletePath={initial ? `/customers/${initial.id}/delete` : undefined}>
      <div className="space-y-6">
        {TEXT_KEYS.map((k) => <Field key={k} label={k}><Input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
        <Field label="Credit days"><Input type="number" min="0" step="1" inputMode="numeric" value={f.creditDays} onChange={(e) => setF({ ...f, creditDays: e.target.value })} /></Field>
        {serverErr && <p role="alert" className="text-sm text-velvet">{serverErr}</p>}
        <div className="flex gap-3 pt-2">
          <Button disabled={invalid || save.isPending} onClick={() => { setServerErr(''); save.mutate({ ...f, creditDays: days }, { onError: (e) => setServerErr(e.message) }) }}>Save</Button>
          <Button variant="ghost" onClick={() => nav('/customers')}>Cancel</Button>
        </div>
      </div>
    </SubPage>
  )
}
