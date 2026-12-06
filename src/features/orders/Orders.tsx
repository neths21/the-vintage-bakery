import { format } from 'date-fns'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, InfoRow, Input, Kpi, KpiRow, Loading, PageHeader, Select, SubPage, Table } from '../../components/ui'
import { day, inr, num } from '../../lib/format'
import { api } from '../../services'
import { ORDER_STATUS } from '../../lib/status'
import { orderTotal, orderUnits, productShortfalls } from '../../services/orders'
import { useCustomers, useFinished, useOrders, useWrite } from '../hooks'


export default function Orders() {
  const orders = useOrders()
  const customers = useCustomers()
  const { can } = useAuth()
  const nav = useNavigate()
  if (orders.isError || customers.isError) return <p role="alert" className="p-10 text-center text-sm text-velvet">Could not load orders. Please retry.</p>
  if (!orders.data || !customers.data) return <Loading />
  const rows = [...orders.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const showPrice = can('price:view')
  return (
    <>
      <PageHeader eyebrow="B2B Orders" title="Orders">
        {can('order:write') && <Link to="/orders/new"><Button><Plus size={16} /> New order</Button></Link>}
      </PageHeader>
      <Card>
        {rows.length === 0 ? <EmptyState title="No orders yet" hint="Create an order for a cafe or restaurant." /> : (
          <Table head={['Order', 'Customer', 'Cups', ...(showPrice ? ['Value'] : []), 'Deliver by', 'Status']}>
            {rows.map((o) => (
              <tr key={o.id} onClick={() => nav(`/orders/${o.id}`)} className="cursor-pointer hover:bg-peach/30">
                <td className="px-4 py-3 font-medium"><Link to={`/orders/${o.id}`} className="hover:underline">{o.number}</Link></td>
                <td className="px-4 py-3">{customers.data.find((c) => c.id === o.customerId)?.name}</td>
                <td className="px-4 py-3 tabular-nums">{num(orderUnits(o.items))}</td>
                {showPrice && <td className="px-4 py-3 tabular-nums">{inr(orderTotal(o.items))}</td>}
                <td className="px-4 py-3">{day(o.deliverBy)}</td>
                <td className="px-4 py-3"><Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

export function OrderDetail() {
  const { id } = useParams()
  const orders = useOrders()
  const customers = useCustomers()
  const products = useFinished()
  const { can } = useAuth()
  const [err, setErr] = useState('')
  const setStatus = useWrite((a: { id: string; status: 'confirmed' | 'cancelled' }) => api.setOrderStatus(a.id, a.status))
  const deliver = useWrite(api.deliverOrder)
  if (!orders.data || !customers.data || !products.data) return <Loading />
  const o = orders.data.find((x) => x.id === id)
  if (!o) return <SubPage title="Order not found" backTo="/orders" backLabel="Orders"><EmptyState title="This order does not exist" /></SubPage>
  const customer = customers.data.find((c) => c.id === o.customerId)
  const short = productShortfalls(o.items, products.data)
  const fail = { onError: (e: Error) => setErr(e.message) }
  const open = o.status === 'draft' || o.status === 'confirmed'
  const showPrice = can('price:view')
  const busy = setStatus.isPending || deliver.isPending

  const actions = can('order:write') && open ? (
    <>
      <Button variant="ghost" disabled={busy} onClick={() => { setErr(''); setStatus.mutate({ id: o.id, status: 'cancelled' }, fail) }}>Cancel order</Button>
      {o.status === 'draft' && <Button disabled={busy} onClick={() => { setErr(''); setStatus.mutate({ id: o.id, status: 'confirmed' }, fail) }}>Confirm order</Button>}
      {o.status === 'confirmed' && <Button disabled={busy || short.length > 0} onClick={() => { setErr(''); deliver.mutate(o.id, fail) }}>{deliver.isPending ? 'Delivering…' : 'Mark delivered'}</Button>}
    </>
  ) : undefined

  return (
    <SubPage bare title={o.number} subtitle={customer?.name} backTo="/orders" backLabel="Orders" actions={actions} deletePath={can('order:write') ? `/orders/${o.id}/delete` : undefined}>
      <KpiRow>
        {showPrice && <Kpi label="Order value" value={inr(orderTotal(o.items))} />}
        <Kpi label="Cups" value={num(orderUnits(o.items))} />
        <Kpi label="Status" value={ORDER_STATUS[o.status].label} tone={o.status === 'delivered' ? 'fern' : o.status === 'cancelled' ? 'velvet' : o.status === 'confirmed' ? 'amber' : 'choc'} />
        <Kpi label="Deliver by" value={day(o.deliverBy)} />
      </KpiRow>
      {err && <p role="alert" className="mb-4 text-sm text-velvet">{err}</p>}
      {open && short.length > 0 && <p role="alert" className="mb-4 text-sm text-velvet">Not enough finished stock for {short.map((s) => s.name).join(', ')}. Plan a production run first.</p>}
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card title="Items">
          <Table compact head={['Product', 'Qty', ...(showPrice ? ['Price', 'Line total'] : []), ...(open ? ['In stock'] : [])]}>
            {o.items.map((it) => {
              const p = products.data.find((x) => x.id === it.productId)
              return (
                <tr key={it.productId}>
                  <td className="px-3 py-2.5 font-medium">{p?.name ?? 'Unknown'}</td>
                  <td className="px-3 py-2.5 tabular-nums">{num(it.qty)}</td>
                  {showPrice && <><td className="px-3 py-2.5 tabular-nums">{inr(it.unitPrice)}</td><td className="px-3 py-2.5 tabular-nums">{inr(it.qty * it.unitPrice)}</td></>}
                  {open && <td className="px-3 py-2.5"><Badge tone={(p?.unitsInStock ?? 0) >= it.qty ? 'ok' : 'bad'}>{num(p?.unitsInStock ?? 0)}</Badge></td>}
                </tr>
              )
            })}
          </Table>
        </Card>
        <Card title="Customer">
          <InfoRow label="Name" value={customer ? <Link to={`/customers/${customer.id}`} className="underline">{customer.name}</Link> : 'n/a'} />
          <InfoRow label="Contact" value={customer ? `${customer.contact} · ${customer.phone}` : 'n/a'} />
          <InfoRow label="Credit terms" value={customer ? `${customer.creditDays} days` : 'n/a'} />
          <InfoRow label="Created" value={day(o.createdAt)} />
          {o.deliveredAt && <InfoRow label="Delivered" value={day(o.deliveredAt)} />}
        </Card>
      </div>
    </SubPage>
  )
}

interface Draft { customerId: string; deliverBy: string; lines: { productId: string; qty: string; unitPrice: string }[] }

export function OrderForm() {
  const customers = useCustomers()
  const products = useFinished()
  const nav = useNavigate()
  const [f, setF] = useState<Draft>(() => ({ customerId: '', deliverBy: format(new Date(), 'yyyy-MM-dd'), lines: [{ productId: '', qty: '', unitPrice: '' }] }))
  const [errs, setErrs] = useState<{ customerId?: string; deliverBy?: string; lines?: string }>({})
  const [serverErr, setServerErr] = useState('')
  const save = useWrite(api.createOrder, (o) => nav(`/orders/${o.id}`))
  if (!customers.data || !products.data) return <Loading />
  const setLine = (i: number, patch: Partial<Draft['lines'][number]>) => setF({ ...f, lines: f.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) })
  const pick = (i: number, productId: string) => setLine(i, { productId, unitPrice: String(products.data.find((p) => p.id === productId)?.wholesalePrice ?? '') })
  const total = f.lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0), 0)

  const submit = () => {
    setServerErr('')
    const e: typeof errs = {}
    if (!f.customerId) e.customerId = 'Choose a customer.'
    if (!f.deliverBy) e.deliverBy = 'Choose a delivery date.'
    const ids = f.lines.map((l) => l.productId)
    if (f.lines.length === 0 || f.lines.some((l) => !l.productId || !Number.isInteger(Number(l.qty)) || Number(l.qty) < 1 || !(Number(l.unitPrice) >= 0) || l.unitPrice === '')) e.lines = 'Each line needs a product, a whole quantity above zero and a price.'
    else if (new Set(ids).size !== ids.length) e.lines = 'Each product can appear only once.'
    setErrs(e)
    if (Object.keys(e).length) return
    save.mutate({ customerId: f.customerId, deliverBy: f.deliverBy, items: f.lines.map((l) => ({ productId: l.productId, qty: Number(l.qty), unitPrice: Number(l.unitPrice) })) }, { onError: (er) => setServerErr(er.message) })
  }

  return (
    <SubPage title="New order" eyebrow="B2B Orders" backTo="/orders" backLabel="Orders">
      <div className="space-y-6">
        <Field label="Customer" error={errs.customerId}>
          <Select value={f.customerId} aria-invalid={!!errs.customerId} onChange={(e) => setF({ ...f, customerId: e.target.value })}>
            <option value="">Select a customer</option>{customers.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Deliver by" error={errs.deliverBy}>
          <Input type="date" value={f.deliverBy} aria-invalid={!!errs.deliverBy} onChange={(e) => setF({ ...f, deliverBy: e.target.value })} />
        </Field>
        <div>
          <span className="eyebrow mb-2 block">Items</span>
          <div className="space-y-3">
            {f.lines.map((l, i) => (
              <div key={i} className="flex items-center gap-3">
                <Select aria-label={`Product ${i + 1}`} value={l.productId} onChange={(e) => pick(i, e.target.value)}>
                  <option value="">Select a product</option>{products.data.map((p) => <option key={p.id} value={p.id}>{p.name} ({num(p.unitsInStock)} in stock)</option>)}
                </Select>
                <Input aria-label={`Quantity ${i + 1}`} type="number" min="1" step="1" inputMode="numeric" placeholder="Qty" value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} className="w-28" />
                <Input aria-label={`Price ${i + 1}`} type="number" min="0" step="any" inputMode="decimal" placeholder="Price" value={l.unitPrice} onChange={(e) => setLine(i, { unitPrice: e.target.value })} className="w-28" />
                <button type="button" aria-label={`Remove line ${i + 1}`} onClick={() => setF({ ...f, lines: f.lines.filter((_, j) => j !== i) })} className="rounded-full p-2 text-choc-500 hover:bg-peach/60"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          {errs.lines && <p role="alert" className="mt-2 text-xs text-velvet">{errs.lines}</p>}
          <Button variant="ghost" className="mt-3" onClick={() => setF({ ...f, lines: [...f.lines, { productId: '', qty: '', unitPrice: '' }] })}><Plus size={16} /> Add item</Button>
        </div>
        <div className="text-sm text-choc-500">Order value <span className="font-display text-xl tabular-nums text-choc">{inr(total)}</span></div>
        {serverErr && <p role="alert" className="text-sm text-velvet">{serverErr}</p>}
        <div className="flex gap-3 pt-2"><Button onClick={submit} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Create order'}</Button><Button variant="ghost" onClick={() => nav('/orders')}>Cancel</Button></div>
      </div>
    </SubPage>
  )
}
