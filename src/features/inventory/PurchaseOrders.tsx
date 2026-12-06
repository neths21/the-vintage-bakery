import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, Input, Loading, PageHeader, Select, SubPage, Table } from '../../components/ui'
import { day, inr, num } from '../../lib/format'
import { api } from '../../services'
import { poTotal } from '../../services/stock'
import type { POItem, POStatus, PurchaseOrder } from '../../types'
import { useIngredients, usePOs, useSuppliers, useWrite } from '../hooks'

const tone = (s: POStatus) => (s === 'received' ? 'ok' : s === 'approved' ? 'warn' : s === 'cancelled' ? 'bad' : 'neutral')
const STEPS: POStatus[] = ['draft', 'approved', 'received']

export default function PurchaseOrders() {
  const { data, isLoading } = usePOs()
  const sups = useSuppliers().data ?? []
  const { can } = useAuth()
  const nav = useNavigate()
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Procurement" title="Purchase orders">
        {can('po:write') && <Link to="/purchase-orders/new"><Button><Plus size={16} /> New PO</Button></Link>}
      </PageHeader>
      <Card>
        {data.length === 0 ? <EmptyState title="No purchase orders" /> : (
          <Table head={['PO', 'Supplier', 'Status', 'Expected', 'Total']}>
            {[...data].reverse().map((p) => (
              <tr key={p.id} onClick={() => nav(`/purchase-orders/${p.id}`)} className="cursor-pointer hover:bg-peach/30">
                <td className="px-4 py-3 font-medium"><Link to={`/purchase-orders/${p.id}`} className="hover:underline">{p.number}</Link></td>
                <td className="px-4 py-3">{sups.find((s) => s.id === p.supplierId)?.name}</td>
                <td className="px-4 py-3"><Badge tone={tone(p.status)}>{p.status}</Badge></td>
                <td className="px-4 py-3">{day(p.expectedAt)}</td>
                <td className="px-4 py-3 tabular-nums">{inr(poTotal(p.items))}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

export function PODetail() {
  const { id } = useParams()
  const pos = usePOs()
  const ings = useIngredients().data ?? []
  const sups = useSuppliers().data ?? []
  const { can, user } = useAuth()
  const [err, setErr] = useState('')
  const status = useWrite((a: { id: string; s: 'draft' | 'approved' | 'cancelled' }) => api.setPurchaseOrderStatus(a.id, a.s))
  const receive = useWrite((poId: string) => api.receivePurchaseOrder(poId, user!.name))
  if (!pos.data) return <Loading />
  const po = pos.data.find((p) => p.id === id)
  if (!po) return <SubPage title="Order not found" backTo="/purchase-orders" backLabel="Purchase orders"><EmptyState title="This purchase order does not exist" /></SubPage>
  const opt = { onError: (e: Error) => setErr(e.message) }
  return (
    <SubPage title={po.number} eyebrow={sups.find((s) => s.id === po.supplierId)?.name} backTo="/purchase-orders" backLabel="Purchase orders">
      <ol className="mb-5 flex gap-2 text-xs" aria-label="Status">
        {STEPS.map((s) => (
          <li key={s} className={`flex items-center gap-1 rounded-full px-3 py-1 ${STEPS.indexOf(po.status) >= STEPS.indexOf(s) && po.status !== 'cancelled' ? 'bg-choc text-cream' : 'bg-peach/60'}`}>
            {STEPS.indexOf(po.status) >= STEPS.indexOf(s) && po.status !== 'cancelled' && <Check size={12} />}{s}
          </li>
        ))}
        {po.status === 'cancelled' && <Badge tone="bad">cancelled</Badge>}
      </ol>
      <p className="mb-4 text-sm text-choc-500">Expected {day(po.expectedAt)}{po.receivedAt ? ` · received ${day(po.receivedAt)}` : ''}</p>
      <ul className="mb-5 space-y-1 text-sm">
        {po.items.map((it, i) => {
          const g = ings.find((x) => x.id === it.ingredientId)
          return <li key={i} className="flex justify-between"><span>{g?.name} · {num(it.qty)} {g?.unit}</span><span className="tabular-nums">{inr(it.qty * it.unitCost)}</span></li>
        })}
        <li className="flex justify-between border-t border-sand pt-2 font-semibold"><span>Total</span><span>{inr(poTotal(po.items))}</span></li>
      </ul>
      {err && <p role="alert" className="mb-2 text-sm text-velvet">{err}</p>}
      <div className="flex flex-wrap gap-2">
        {po.status === 'draft' && can('po:write') && <Button onClick={() => status.mutate({ id: po.id, s: 'approved' }, opt)}>Approve</Button>}
        {po.status === 'approved' && can('po:receive') && <Button onClick={() => receive.mutate(po.id, opt)}>Receive stock</Button>}
        {(po.status === 'draft' || po.status === 'approved') && can('po:write') && <Button variant="danger" onClick={() => status.mutate({ id: po.id, s: 'cancelled' }, opt)}>Cancel order</Button>}
      </div>
    </SubPage>
  )
}

export function POForm() {
  const nav = useNavigate()
  const sups = useSuppliers().data ?? []
  const ings = useIngredients().data ?? []
  const [supplierId, setSupplierId] = useState('')
  const [expectedAt, setExpectedAt] = useState('')
  const [items, setItems] = useState<POItem[]>([])
  const [err, setErr] = useState('')
  const create = useWrite(api.createPurchaseOrder, (po: PurchaseOrder) => nav(`/purchase-orders/${po.id}`))
  const avail = ings.filter((i) => i.supplierId === supplierId)
  const add = () => { const i = avail.find((a) => !items.some((x) => x.ingredientId === a.id)) ?? avail[0]; if (i) setItems([...items, { ingredientId: i.id, qty: i.reorderQty, unitCost: i.costPerUnit }]) }
  const patch = (idx: number, p: Partial<POItem>) => setItems(items.map((x, i) => (i === idx ? { ...x, ...p } : x)))
  const submit = () => {
    if (!supplierId || !expectedAt) return setErr('Choose a supplier and expected date')
    if (items.some((i) => i.qty <= 0)) return setErr('Quantities must be positive')
    create.mutate({ supplierId, expectedAt, items }, { onError: (e) => setErr(e.message) })
  }
  return (
    <SubPage title="New purchase order" eyebrow="Procurement" backTo="/purchase-orders" backLabel="Purchase orders">
      <div className="space-y-3">
        <Field label="Supplier"><Select value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setItems([]) }}>
          <option value="">Select…</option>{sups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        <Field label="Expected delivery"><Input type="date" value={expectedAt} onChange={(e) => setExpectedAt(e.target.value)} /></Field>
        <div className="eyebrow">Line items</div>
        {items.map((it, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <Select aria-label="Item" value={it.ingredientId} onChange={(e) => { const g = ings.find((x) => x.id === e.target.value)!; patch(idx, { ingredientId: g.id, unitCost: g.costPerUnit }) }}>
              {avail.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
            <Input aria-label="Quantity" type="number" min={0} className="w-24" value={it.qty} onChange={(e) => patch(idx, { qty: Number(e.target.value) })} />
            <button aria-label="Remove line" onClick={() => setItems(items.filter((_, i) => i !== idx))}><Trash2 size={16} /></button>
          </div>
        ))}
        <Button variant="ghost" onClick={add} disabled={!supplierId}><Plus size={14} /> Add line</Button>
        <div className="text-right font-semibold">{inr(poTotal(items))}</div>
        {err && <p role="alert" className="text-sm text-velvet">{err}</p>}
        <div className="flex gap-2"><Button onClick={submit} disabled={create.isPending}>Create draft</Button><Button variant="ghost" onClick={() => nav('/purchase-orders')}>Cancel</Button></div>
      </div>
    </SubPage>
  )
}
