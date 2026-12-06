import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, InfoRow, Input, Kpi, KpiRow, Loading, PageHeader, Select, SubPage, Table } from '../../components/ui'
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
        {can('po:write') && <Link to="/purchase-orders/new"><Button><Plus size={16} /> New purchase order</Button></Link>}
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
  const status = useWrite((a: { id: string; s: 'approved' | 'cancelled' }) => api.setPurchaseOrderStatus(a.id, a.s))
  const receive = useWrite((poId: string) => api.receivePurchaseOrder(poId, user!.name))
  if (!pos.data) return <Loading />
  const po = pos.data.find((p) => p.id === id)
  if (!po) return <SubPage title="Order not found" backTo="/purchase-orders" backLabel="Purchase orders"><EmptyState title="This purchase order does not exist" /></SubPage>
  const supplier = sups.find((s) => s.id === po.supplierId)
  const showCost = can('cost:view')
  const opt = { onError: (e: Error) => setErr(e.message) }
  const actions = (
    <>
      {po.status === 'draft' && can('po:write') && <Button variant="ghost" onClick={() => status.mutate({ id: po.id, s: 'approved' }, opt)}>Approve</Button>}
      {po.status === 'approved' && can('po:receive') && <Button onClick={() => receive.mutate(po.id, opt)}>Receive stock</Button>}
      {(po.status === 'draft' || po.status === 'approved') && can('po:write') && <Button variant="danger" onClick={() => status.mutate({ id: po.id, s: 'cancelled' }, opt)}>Cancel order</Button>}
    </>
  )
  return (
    <SubPage bare title={po.number} subtitle={`${supplier?.name ?? ''} · created ${day(po.createdAt)}`} backTo="/purchase-orders" backLabel="Purchase orders" actions={actions} deletePath={can('po:write') ? `/purchase-orders/${po.id}/delete` : undefined}>
      {err && <p role="alert" className="mb-3 text-sm text-velvet">{err}</p>}
      <KpiRow>
        {showCost ? <Kpi label="Order total" value={inr(poTotal(po.items))} sub={`${po.items.length} line ${po.items.length === 1 ? 'item' : 'items'}`} /> : <Kpi label="Line items" value={String(po.items.length)} />}
        <Kpi label="Status" value={po.status[0].toUpperCase() + po.status.slice(1)} tone={po.status === 'cancelled' ? 'velvet' : po.status === 'received' ? 'choc' : 'amber'} />
        <Kpi label="Expected delivery" value={day(po.expectedAt)} />
        <Kpi label="Received" value={po.receivedAt ? day(po.receivedAt) : 'Pending'} />
      </KpiRow>
      <ol className="mb-4 flex gap-2 text-xs" aria-label="Status">
        {STEPS.map((s) => (
          <li key={s} className={`flex items-center gap-1 rounded-full px-3 py-1 ${STEPS.indexOf(po.status) >= STEPS.indexOf(s) && po.status !== 'cancelled' ? 'bg-choc text-cream' : 'bg-peach/60'}`}>
            {STEPS.indexOf(po.status) >= STEPS.indexOf(s) && po.status !== 'cancelled' && <Check size={12} />}<span className="capitalize">{s}</span>
          </li>
        ))}
        {po.status === 'cancelled' && <Badge tone="bad">Cancelled</Badge>}
      </ol>
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card title="Line items">
          <Table head={['Item', 'Quantity', ...(showCost ? ['Unit cost', 'Line total'] : [])]}>
            {po.items.map((it, i) => {
              const g = ings.find((x) => x.id === it.ingredientId)
              return (
                <tr key={i}>
                  <td className="px-4 py-3 font-medium">{g?.name ?? 'Unknown item'}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{num(it.qty)} {g?.unit}</td>
                  {showCost && <td className="whitespace-nowrap px-4 py-3 tabular-nums">{inr(it.unitCost)}</td>}
                  {showCost && <td className="whitespace-nowrap px-4 py-3 tabular-nums">{inr(it.qty * it.unitCost)}</td>}
                </tr>
              )
            })}
            {showCost && <tr className="font-semibold"><td className="px-4 py-3" colSpan={3}>Total</td><td className="whitespace-nowrap px-4 py-3 tabular-nums">{inr(poTotal(po.items))}</td></tr>}
          </Table>
        </Card>
        <Card title="Supplier">
          <InfoRow label="Name" value={supplier?.name ?? 'n/a'} />
          <InfoRow label="Contact" value={supplier?.contact ?? 'n/a'} />
          <InfoRow label="Phone" value={supplier?.phone ?? 'n/a'} />
        </Card>
      </div>
    </SubPage>
  )
}

export function POForm() {
  const nav = useNavigate()
  const { can } = useAuth()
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
    <SubPage title="New purchase order" eyebrow="Procurement" backTo="/purchase-orders" backLabel="Purchase orders"
      aside={
        <Card title="Order summary">
          <InfoRow label="Supplier" value={sups.find((s) => s.id === supplierId)?.name ?? 'Not chosen'} />
          <InfoRow label="Contact" value={sups.find((s) => s.id === supplierId)?.contact ?? 'n/a'} />
          <InfoRow label="Expected" value={expectedAt ? day(expectedAt) : 'Not set'} />
          <InfoRow label="Line items" value={String(items.length)} />
          {can('cost:view') && <InfoRow label="Total" value={<span className="font-display text-lg">{inr(poTotal(items))}</span>} />}
        </Card>
      }>
      <div className="space-y-5">
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Supplier"><Select value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setItems([]) }}>
          <option value="">Select…</option>{sups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        <Field label="Expected delivery"><Input type="date" value={expectedAt} onChange={(e) => setExpectedAt(e.target.value)} /></Field>
        </div>
        <div className="space-y-3">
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
        </div>
        {err && <p role="alert" className="text-sm text-velvet">{err}</p>}
        <div className="flex gap-3 border-t border-sand pt-5"><Button onClick={submit} disabled={create.isPending}>Create draft</Button><Button variant="ghost" onClick={() => nav('/purchase-orders')}>Cancel</Button></div>
      </div>
    </SubPage>
  )
}
