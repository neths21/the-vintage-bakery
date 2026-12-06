import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, Input, Loading, PageHeader, SubPage, Select, Table } from '../../components/ui'
import { day, daysUntil, inr, num } from '../../lib/format'
import { api } from '../../services'
import { stockStatus } from '../../services/stock'
import type { Ingredient } from '../../types'
import { useBatches, useCategories, useIngredients, useMovements, useSuppliers, useWrite } from '../hooks'

export const StatusBadge = ({ i }: { i: Ingredient }) => {
  const s = stockStatus(i)
  return <Badge tone={s === 'ok' ? 'ok' : s === 'low' ? 'warn' : 'bad'}>{s === 'ok' ? 'In stock' : s === 'low' ? 'Reorder' : 'Out of stock'}</Badge>
}

export default function Ingredients() {
  const { data, isLoading } = useIngredients()
  const cats = useCategories().data ?? []
  const { can } = useAuth()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [onlyLow, setOnlyLow] = useState(false)
  const showCost = can('cost:view')

  if (isLoading || !data) return <Loading />
  const rows = data.filter((i) =>
    (!q || `${i.name} ${i.sku}`.toLowerCase().includes(q.toLowerCase())) &&
    (!cat || i.categoryId === cat) && (!onlyLow || stockStatus(i) !== 'ok'))

  return (
    <>
      <PageHeader eyebrow="Inventory" title="Ingredients & materials">
        {can('inventory:write') && <Link to="/inventory/new"><Button><Plus size={16} /> Add item</Button></Link>}
      </PageHeader>
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-sand p-4">
          <div className="relative min-w-52 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-choc-500" />
            <Input aria-label="Search" placeholder="Search name or SKU" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
          </div>
          <Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className="w-48">
            <option value="">All categories</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} /> Needs attention</label>
        </div>
        {rows.length === 0 ? <EmptyState title="No items match" /> : (
          <Table head={['Item', 'Category', 'On hand', 'Reorder at', 'Status', ...(showCost ? ['Value'] : [])]}>
            {rows.map((i) => (
              <tr key={i.id} onClick={() => nav(`/inventory/${i.id}`)} className="cursor-pointer hover:bg-peach/30">
                <td className="px-4 py-3"><Link to={`/inventory/${i.id}`} className="font-medium hover:underline">{i.name}</Link><div className="text-xs text-choc-500">{i.sku}</div></td>
                <td className="px-4 py-3">{cats.find((c) => c.id === i.categoryId)?.name}</td>
                <td className="px-4 py-3 tabular-nums">{num(i.onHand)} {i.unit}</td>
                <td className="px-4 py-3 tabular-nums">{num(i.reorderLevel)} {i.unit}</td>
                <td className="px-4 py-3"><StatusBadge i={i} /></td>
                {showCost && <td className="px-4 py-3 tabular-nums">{inr(i.onHand * i.costPerUnit)}</td>}
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

export function IngredientDetail() {
  const { id } = useParams()
  const { can } = useAuth()
  const ings = useIngredients()
  const batchesQ = useBatches()
  const movesQ = useMovements()
  if (!ings.data || !batchesQ.data || !movesQ.data) return <Loading />
  const live = ings.data.find((i) => i.id === id)
  if (!live) return <SubPage title="Item not found" backTo="/inventory" backLabel="Ingredients"><EmptyState title="This item does not exist" /></SubPage>
  const batches = batchesQ.data.filter((b) => b.ingredientId === live.id && b.qty > 0).sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
  const moves = movesQ.data.filter((m) => m.ingredientId === live.id).slice(0, 8)
  return (
    <SubPage title={live.name} eyebrow={live.sku} backTo="/inventory" backLabel="Ingredients">
      <div className="mb-5 flex items-center gap-3"><StatusBadge i={live} /><span className="text-sm">{num(live.onHand)} {live.unit} on hand · {live.storage}</span></div>
      <h3 className="eyebrow mb-2">Batches (earliest expiry first)</h3>
      <ul className="mb-5 space-y-1 text-sm">
        {batches.length === 0 && <li className="text-choc-500">No stock lots.</li>}
        {batches.map((b) => (
          <li key={b.id} className="flex justify-between"><span>{b.lotNo} · {num(b.qty)} {live.unit}</span>
            <Badge tone={daysUntil(b.expiresAt) <= 7 ? 'bad' : 'neutral'}>exp {day(b.expiresAt)}</Badge></li>
        ))}
      </ul>
      <h3 className="eyebrow mb-2">Recent movements</h3>
      <ul className="mb-6 space-y-1 text-sm">
        {moves.map((m) => <li key={m.id} className="flex justify-between"><span>{day(m.at)} · {m.type} · {m.note}</span><span className="tabular-nums">{m.qty > 0 ? '+' : ''}{num(m.qty)}</span></li>)}
      </ul>
      <div className="flex gap-2">
        {can('movement:write') && <Link to={`/movements/new?item=${live.id}`}><Button>Log movement</Button></Link>}
        {can('inventory:write') && <Link to={`/inventory/${live.id}/edit`}><Button variant="ghost">Edit</Button></Link>}
      </div>
    </SubPage>
  )
}

export function MovementForm() {
  const ings = useIngredients().data ?? []
  const { user } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [f, setF] = useState({ ingredientId: params.get('item') ?? '', type: 'production' as 'production' | 'wastage' | 'adjustment', qty: '', note: '' })
  const [err, setErr] = useState('')
  const back = () => nav(-1)
  const m = useWrite(api.recordMovement, back)
  const submit = () => {
    const qty = Number(f.qty)
    if (!f.ingredientId) return setErr('Choose an item')
    if (!qty) return setErr('Enter a quantity')
    setErr('')
    m.mutate({ ingredientId: f.ingredientId, type: f.type, qty, note: f.note || f.type, by: user!.name }, { onError: (e) => setErr(e.message) })
  }
  return (
    <SubPage title="Log stock movement" eyebrow="Ledger" backTo="/movements" backLabel="Stock movements">
      <div className="space-y-3">
        <Field label="Item"><Select value={f.ingredientId} onChange={(e) => setF({ ...f, ingredientId: e.target.value })}>
          <option value="">Select…</option>{ings.map((i) => <option key={i.id} value={i.id}>{i.name} ({num(i.onHand)} {i.unit})</option>)}</Select></Field>
        <Field label="Type"><Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as typeof f.type })}>
          <option value="production">Used in production</option><option value="wastage">Wastage</option><option value="adjustment">Adjustment (+/−)</option></Select></Field>
        <Field label="Quantity"><Input type="number" step="any" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
        <Field label="Note"><Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. Batch RV-0412" /></Field>
        {err && <p role="alert" className="text-sm text-velvet">{err}</p>}
        <div className="flex gap-2"><Button onClick={submit} disabled={m.isPending}>Record</Button><Button variant="ghost" onClick={back}>Cancel</Button></div>
      </div>
    </SubPage>
  )
}

export function IngredientForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const ings = useIngredients()
  const cats = useCategories().data ?? []
  const sups = useSuppliers().data ?? []
  if (!ings.data) return <Loading />
  return <IngredientFields key={id ?? 'new'} initial={id ? ings.data.find((i) => i.id === id) : undefined} cats={cats} sups={sups} onDone={() => nav(id ? `/inventory/${id}` : '/inventory')} />
}

function IngredientFields({ initial, cats, sups, onDone }: { initial?: Ingredient; cats: { id: string; name: string }[]; sups: { id: string; name: string }[]; onDone: () => void }) {
  const [f, setF] = useState<Partial<Ingredient>>(initial ?? { unit: 'kg', storage: 'ambient', onHand: 0 })
  const [err, setErr] = useState('')
  const save = useWrite(api.saveIngredient, onDone)
  const set = <K extends keyof Ingredient>(k: K, v: Ingredient[K]) => setF({ ...f, [k]: v })
  const numIn = (k: 'reorderLevel' | 'reorderQty' | 'costPerUnit' | 'shelfLifeDays' | 'onHand', label: string) => (
    <Field label={label}><Input type="number" min={0} step="any" value={f[k] ?? ''} onChange={(e) => set(k, Number(e.target.value))} /></Field>)
  const submit = () => {
    if (!f.name || !f.sku || !f.categoryId || !f.supplierId) return setErr('Name, SKU, category and supplier are required')
    save.mutate({ unit: 'kg', storage: 'ambient', onHand: 0, reorderLevel: 0, reorderQty: 0, costPerUnit: 0, shelfLifeDays: 30, ...f } as Ingredient,
      { onError: (e) => setErr(e.message) })
  }
  return (
    <SubPage title={f.id ? 'Edit item' : 'Add item'} eyebrow="Inventory" backTo={f.id ? `/inventory/${f.id}` : '/inventory'} backLabel={f.id ? 'Item details' : 'Ingredients'}>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><Field label="Name"><Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} /></Field></div>
        <Field label="SKU"><Input value={f.sku ?? ''} onChange={(e) => set('sku', e.target.value)} /></Field>
        <Field label="Unit"><Select value={f.unit} onChange={(e) => set('unit', e.target.value as Ingredient['unit'])}>{['kg', 'g', 'l', 'ml', 'pcs'].map((u) => <option key={u}>{u}</option>)}</Select></Field>
        <Field label="Category"><Select value={f.categoryId ?? ''} onChange={(e) => set('categoryId', e.target.value)}><option value="">Select…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Supplier"><Select value={f.supplierId ?? ''} onChange={(e) => set('supplierId', e.target.value)}><option value="">Select…</option>{sups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        {numIn('reorderLevel', 'Reorder level')}{numIn('reorderQty', 'Reorder qty')}
        {numIn('costPerUnit', 'Cost / unit (₹)')}{numIn('shelfLifeDays', 'Shelf life (days)')}
        <Field label="Storage"><Select value={f.storage} onChange={(e) => set('storage', e.target.value as Ingredient['storage'])}><option value="ambient">Ambient</option><option value="chilled">Chilled</option><option value="frozen">Frozen</option></Select></Field>
        {!f.id && numIn('onHand', 'Opening stock')}
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-velvet">{err}</p>}
      <div className="mt-4 flex gap-2"><Button onClick={submit} disabled={save.isPending}>Save</Button><Button variant="ghost" onClick={onDone}>Cancel</Button></div>
    </SubPage>
  )
}
