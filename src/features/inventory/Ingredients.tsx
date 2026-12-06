import { useState } from 'react'
import { Box, Candy, Droplets, LayoutGrid, List, Package, Plus, Search, Wheat, type LucideIcon } from 'lucide-react'
import { format } from 'date-fns'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, InfoRow, Input, Kpi, KpiRow, Loading, PageHeader, Select, SubPage, Table } from '../../components/ui'
import { day, daysUntil, inr, num } from '../../lib/format'
import { api } from '../../services'
import { expiringSoonLots, stockStatus } from '../../services/stock'
import type { Ingredient } from '../../types'
import { useBatches, useCategories, useIngredients, useMovements, useSuppliers, useWrite } from '../hooks'

const CAT_ICON: Record<string, LucideIcon> = { c1: Wheat, c2: Droplets, c3: Candy, c4: Box, c5: Package }

export function ItemThumb({ item, size = 'sm' }: { item: Ingredient; size?: 'sm' | 'lg' }) {
  const [broken, setBroken] = useState(false)
  const Icon = CAT_ICON[item.categoryId] ?? Box
  const box = size === 'lg' ? 'h-24 w-24 rounded-2xl' : 'h-10 w-10 rounded-lg'
  return item.imageUrl && !broken
    ? <img src={item.imageUrl} alt={item.name} loading="lazy" onError={() => setBroken(true)} className={`${box} shrink-0 object-cover`} />
    : <span className={`${box} grid shrink-0 place-items-center bg-peach/60 text-choc-500`} aria-hidden><Icon size={size === 'lg' ? 40 : 20} /></span>
}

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
  const [params, setParams] = useSearchParams()
  const filter = params.get('filter') ?? ''
  const view = params.get('view') === 'grid' ? 'grid' : 'list'
  const setView = (v: string) => { const p = new URLSearchParams(params); if (v === 'grid') p.set('view', 'grid'); else p.delete('view'); setParams(p) }
  const batches = useBatches().data ?? []
  const showCost = can('cost:view')

  if (isLoading || !data) return <Loading />
  const expiringIds = new Set(expiringSoonLots(batches).map((b) => b.ingredientId))
  const rows = data.filter((i) =>
    (!q || `${i.name} ${i.sku}`.toLowerCase().includes(q.toLowerCase())) &&
    (!cat || i.categoryId === cat) &&
    (filter === '' || (filter === 'reorder' && stockStatus(i) !== 'ok') || (filter === 'out' && stockStatus(i) === 'out') || (filter === 'expiring' && expiringIds.has(i.id))))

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
          <div className="w-full sm:w-48"><Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All categories</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select></div>
          <div className="w-full sm:w-52"><Select aria-label="Stock filter" value={filter} onChange={(e) => { const p = new URLSearchParams(params); if (e.target.value) p.set('filter', e.target.value); else p.delete('filter'); setParams(p) }}>
            <option value="">All stock</option>
            <option value="reorder">Needs reorder</option>
            <option value="out">Out of stock</option>
            <option value="expiring">Expiring in 7 days</option>
          </Select></div>
          <div className="inline-flex overflow-hidden rounded-full border border-sand" role="group" aria-label="View">
            {([['list', List, 'List view'], ['grid', LayoutGrid, 'Image view']] as const).map(([v, Icon, label]) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} aria-label={label} title={label}
                className={`px-3 py-2 transition motion-reduce:transition-none ${view === v ? 'bg-choc text-cream' : 'bg-white text-choc-500 hover:bg-peach/40'}`}><Icon size={16} /></button>
            ))}
          </div>
        </div>
        {rows.length === 0 ? <EmptyState title="No items match" /> : view === 'grid' ? (
          <ul className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4">
            {rows.map((i) => (
              <li key={i.id}>
                <Link to={`/inventory/${i.id}`} className="flex h-full flex-col gap-3 rounded-2xl border border-sand bg-white p-4 transition hover:shadow-md motion-reduce:transition-none">
                  <div className="flex items-start justify-between gap-2"><ItemThumb item={i} size="lg" /><StatusBadge i={i} /></div>
                  <div>
                    <div className="font-medium">{i.name}</div>
                    <div className="text-xs text-choc-500">{i.sku} · {cats.find((c) => c.id === i.categoryId)?.name}</div>
                  </div>
                  <div className="mt-auto flex items-end justify-between text-sm">
                    <div><div className="eyebrow">On hand</div><div className="tabular-nums">{num(i.onHand)} {i.unit}</div></div>
                    {showCost && <div className="text-right"><div className="eyebrow">Value</div><div className="tabular-nums">{inr(i.onHand * i.costPerUnit)}</div></div>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Table head={['Item', 'Category', 'On hand', 'Reorder at', 'Status', ...(showCost ? ['Value'] : [])]}>
            {rows.map((i) => (
              <tr key={i.id} onClick={() => nav(`/inventory/${i.id}`)} className="cursor-pointer hover:bg-peach/30">
                <td className="px-4 py-3"><div className="flex items-center gap-3"><ItemThumb item={i} /><div><Link to={`/inventory/${i.id}`} className="font-medium hover:underline">{i.name}</Link><div className="text-xs text-choc-500">{i.sku}</div></div></div></td>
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
  const cats = useCategories().data ?? []
  const sups = useSuppliers().data ?? []
  if (!ings.data || !batchesQ.data || !movesQ.data) return <Loading />
  const live = ings.data.find((i) => i.id === id)
  if (!live) return <SubPage title="Item not found" backTo="/inventory" backLabel="Ingredients"><EmptyState title="This item does not exist" /></SubPage>
  const showCost = can('cost:view')
  const st = stockStatus(live)
  const supplier = sups.find((s) => s.id === live.supplierId)
  const batches = batchesQ.data.filter((b) => b.ingredientId === live.id && b.qty > 0).sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
  const moves = movesQ.data.filter((m) => m.ingredientId === live.id).slice(0, 8)
  const actions = (
    <>
      {can('movement:write') && <Link to={`/movements/new?item=${live.id}`}><Button variant="ghost">Record stock movement</Button></Link>}
      {can('inventory:write') && <Link to={`/inventory/${live.id}/edit`}><Button>Edit item</Button></Link>}
    </>
  )
  return (
    <SubPage bare title={live.name} subtitle={`${live.sku} · ${cats.find((c) => c.id === live.categoryId)?.name ?? ''}`} backTo="/inventory" backLabel="Back to Ingredients" actions={actions}>
      <KpiRow>
        <Kpi label="On hand" value={num(live.onHand)} sub={live.unit} tone={st === 'ok' ? 'choc' : st === 'low' ? 'amber' : 'velvet'} />
        {showCost ? <Kpi label="Stock value" value={inr(live.onHand * live.costPerUnit)} sub={`${inr(live.costPerUnit)} per ${live.unit}`} /> : <Kpi label="Status" value={st === 'ok' ? 'In stock' : st === 'low' ? 'Reorder' : 'Out'} />}
        <Kpi label="Reorder level" value={num(live.reorderLevel)} sub={live.unit} />
        <Kpi label="Reorder quantity" value={num(live.reorderQty)} sub={live.unit} />
      </KpiRow>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Item details">
          <div className="mb-3"><ItemThumb item={live} size="lg" /></div>
          <InfoRow label="SKU" value={live.sku} />
          <InfoRow label="Category" value={cats.find((c) => c.id === live.categoryId)?.name ?? 'n/a'} />
          <InfoRow label="Unit" value={live.unit} />
          <InfoRow label="Status" value={<StatusBadge i={live} />} />
          <InfoRow label="Storage" value={<span className="capitalize">{live.storage}</span>} />
          <InfoRow label="Shelf life" value={`${live.shelfLifeDays} days`} />
        </Card>
        <div className="flex flex-col gap-4">
          <Card title="Supplier">
            <InfoRow label="Name" value={supplier?.name ?? 'n/a'} />
            <InfoRow label="Contact" value={supplier ? [supplier.contact, supplier.phone].filter(Boolean).join(' · ') || 'n/a' : 'n/a'} />
            {showCost && <InfoRow label="Cost per unit" value={inr(live.costPerUnit)} />}
          </Card>
          <Card title="Batches" actions={<span className="text-xs text-choc-500">Earliest expiry first</span>}>
            {batches.length === 0 ? <p className="text-sm text-choc-500">No stock lots.</p> : batches.map((b) => (
              <InfoRow key={b.id} label={`${b.lotNo} · ${num(b.qty)} ${live.unit}`} value={<Badge tone={daysUntil(b.expiresAt) <= 7 ? 'bad' : 'neutral'}>exp {day(b.expiresAt)}</Badge>} />
            ))}
          </Card>
        </div>
      </div>
      <Card title="Recent movements" className="mt-4" actions={<Link to="/movements" className="text-xs underline">All movements</Link>}>
        {moves.length === 0 ? <p className="text-sm text-choc-500">No movements yet.</p> : moves.map((m) => (
          <InfoRow key={m.id} label={`${day(m.at)} · ${m.type}`} value={<span className="tabular-nums">{m.qty > 0 ? '+' : ''}{num(m.qty)} {live.unit}</span>} />
        ))}
      </Card>
    </SubPage>
  )
}

type MovementKind = 'purchase' | 'production' | 'adjustment' | 'wastage'
const KINDS: { value: MovementKind; label: string; hint: string }[] = [
  { value: 'purchase', label: 'Stock received', hint: 'Adds stock and books a new batch.' },
  { value: 'production', label: 'Stock consumed', hint: 'Used in production. Takes from the earliest expiring batch first.' },
  { value: 'adjustment', label: 'Stock adjustment', hint: 'Correct a count. Use a negative number to remove stock.' },
  { value: 'wastage', label: 'Stock wastage', hint: 'Spoiled, damaged or lost. Takes from the earliest expiring batch first.' },
]

function ItemSnapshot({ item }: { item?: Ingredient }) {
  const batches = (useBatches().data ?? []).filter((b) => b.ingredientId === item?.id && b.qty > 0).sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
  if (!item) return <Card title="Item snapshot"><p className="text-sm text-choc-500">Choose an item to see its current stock and batches.</p></Card>
  return (
    <Card title="Item snapshot">
      <div className="mb-3 flex items-center gap-3"><ItemThumb item={item} /><div><div className="font-medium">{item.name}</div><div className="text-xs text-choc-500">{item.sku}</div></div></div>
      <InfoRow label="On hand" value={`${num(item.onHand)} ${item.unit}`} />
      <InfoRow label="Reorder level" value={`${num(item.reorderLevel)} ${item.unit}`} />
      <InfoRow label="Status" value={<StatusBadge i={item} />} />
      <div className="eyebrow mb-1 mt-4">Batches, earliest expiry first</div>
      {batches.length === 0 ? <p className="text-sm text-choc-500">No batches with stock.</p> : batches.map((b) => <InfoRow key={b.id} label={`${b.lotNo} · ${num(b.qty)} ${item.unit}`} value={`exp ${day(b.expiresAt)}`} />)}
    </Card>
  )
}

export function MovementForm() {
  const ings = useIngredients().data ?? []
  const { user } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [f, setF] = useState({ ingredientId: params.get('item') ?? '', type: (params.get('type') as MovementKind) || 'production', qty: '', note: '', lotNo: '', expiresAt: '' })
  const [errs, setErrs] = useState<{ ingredientId?: string; qty?: string; note?: string; expiresAt?: string }>({})
  const [serverErr, setServerErr] = useState('')
  const back = () => nav(-1)
  const m = useWrite(api.recordMovement, back)
  const ing = ings.find((i) => i.id === f.ingredientId)
  const kind = KINDS.find((k) => k.value === f.type)!

  const validate = () => {
    const e: typeof errs = {}
    const qty = Number(f.qty)
    if (!f.ingredientId) e.ingredientId = 'Choose an item.'
    if (f.qty.trim() === '' || Number.isNaN(qty)) e.qty = 'Enter a quantity.'
    else if (f.type === 'adjustment' && qty === 0) e.qty = 'An adjustment cannot be zero. Use a negative number to remove stock.'
    else if (f.type !== 'adjustment' && qty <= 0) e.qty = 'Quantity must be greater than zero.'
    else if (ing && ((f.type === 'production' || f.type === 'wastage') ? qty : f.type === 'adjustment' && qty < 0 ? -qty : 0) > ing.onHand) e.qty = `Only ${num(ing.onHand)} ${ing.unit} on hand.`
    if ((f.type === 'wastage' || f.type === 'adjustment') && !f.note.trim()) e.note = 'Give a reason for wastage and adjustments.'
    if (f.type === 'purchase' && f.expiresAt && f.expiresAt < format(new Date(), 'yyyy-MM-dd')) e.expiresAt = 'Expiry date cannot be in the past.'
    setErrs(e)
    return Object.keys(e).length === 0
  }
  const submit = () => {
    setServerErr('')
    if (!validate()) return
    m.mutate({
      ingredientId: f.ingredientId, type: f.type, qty: Number(f.qty), note: f.note.trim() || kind.label, by: user!.name,
      ...(f.type === 'purchase' ? { lotNo: f.lotNo, expiresAt: f.expiresAt || undefined } : {}),
    }, { onError: (e) => setServerErr(e.message) })
  }
  return (
    <SubPage title="Record stock movement" eyebrow="Ledger" backTo="/movements" backLabel="Stock movements" aside={<ItemSnapshot item={ing} />}>
      <div className="space-y-6">
        <div>
          <span className="eyebrow mb-2 block">Movement type</span>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Movement type">
            {KINDS.map((k) => (
              <button key={k.value} type="button" role="radio" aria-checked={f.type === k.value} onClick={() => { setF({ ...f, type: k.value }); setErrs({}) }}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${f.type === k.value ? 'border-choc bg-choc text-cream' : 'border-sand bg-white hover:bg-peach/40'}`}>
                {k.label}
              </button>
            ))}
          </div>
          <span className="mt-3 block text-xs text-choc-500">{kind.hint}</span>
        </div>
        <Field label="Item" error={errs.ingredientId}>
          <Select value={f.ingredientId} onChange={(e) => setF({ ...f, ingredientId: e.target.value })} aria-invalid={!!errs.ingredientId}>
            <option value="">Select an item</option>{ings.map((i) => <option key={i.id} value={i.id}>{i.name} ({num(i.onHand)} {i.unit} on hand)</option>)}
          </Select>
        </Field>
        <Field label={`Quantity${ing ? ` (${ing.unit})` : ''}`} error={errs.qty}>
          <Input type="number" step="any" inputMode="decimal" value={f.qty} aria-invalid={!!errs.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} />
        </Field>
        {f.type === 'purchase' && (
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Lot number (optional)"><Input value={f.lotNo} onChange={(e) => setF({ ...f, lotNo: e.target.value })} placeholder="Generated if left empty" /></Field>
            <Field label={`Expiry date (optional)`} error={errs.expiresAt}>
              <Input type="date" min={format(new Date(), 'yyyy-MM-dd')} value={f.expiresAt} onChange={(e) => setF({ ...f, expiresAt: e.target.value })} />
              {ing && !f.expiresAt && <span className="mt-2 block text-xs text-choc-500">Defaults to {ing.shelfLifeDays} days from today.</span>}
            </Field>
          </div>
        )}
        <Field label={f.type === 'wastage' || f.type === 'adjustment' ? 'Reason' : 'Note (optional)'} error={errs.note}>
          <Input value={f.note} aria-invalid={!!errs.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={f.type === 'production' ? 'e.g. Batch RV-0412' : f.type === 'purchase' ? 'e.g. Delivery note 4471' : 'e.g. Melted in transit'} />
        </Field>
        {serverErr && <p role="alert" className="text-sm text-velvet">{serverErr}</p>}
        <div className="flex gap-3 pt-2"><Button onClick={submit} disabled={m.isPending}>{m.isPending ? 'Recording…' : 'Record movement'}</Button><Button variant="ghost" onClick={back}>Cancel</Button></div>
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
    <SubPage title={f.id ? 'Edit item' : 'Add item'} eyebrow="Inventory" backTo={f.id ? `/inventory/${f.id}` : '/inventory'} backLabel={f.id ? 'Item details' : 'Ingredients'}
      aside={
        <Card title="Preview">
          <div className="flex items-center gap-4">
            <ItemThumb item={{ ...f, categoryId: f.categoryId ?? '', name: f.name || 'New item' } as Ingredient} size="lg" />
            <div className="min-w-0">
              <div className="truncate font-medium">{f.name || 'New item'}</div>
              <div className="text-xs text-choc-500">{f.sku || 'No SKU yet'}</div>
              <div className="mt-1 text-xs text-choc-500">{cats.find((c) => c.id === f.categoryId)?.name ?? 'No category'}</div>
            </div>
          </div>
          <p className="mt-4 text-xs text-choc-500">Paste an image URL to show a photo. Without one, a category icon is used.</p>
        </Card>
      }>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2 lg:col-span-2"><Field label="Name"><Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} /></Field></div>
        <Field label="SKU"><Input value={f.sku ?? ''} onChange={(e) => set('sku', e.target.value)} /></Field>
        <Field label="Unit"><Select value={f.unit} onChange={(e) => set('unit', e.target.value as Ingredient['unit'])}>{['kg', 'g', 'l', 'ml', 'pcs'].map((u) => <option key={u}>{u}</option>)}</Select></Field>
        <Field label="Category"><Select value={f.categoryId ?? ''} onChange={(e) => set('categoryId', e.target.value)}><option value="">Select…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Supplier"><Select value={f.supplierId ?? ''} onChange={(e) => set('supplierId', e.target.value)}><option value="">Select…</option>{sups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        {numIn('reorderLevel', 'Reorder level')}{numIn('reorderQty', 'Reorder qty')}
        {numIn('costPerUnit', 'Cost / unit (₹)')}{numIn('shelfLifeDays', 'Shelf life (days)')}
        <Field label="Storage"><Select value={f.storage} onChange={(e) => set('storage', e.target.value as Ingredient['storage'])}><option value="ambient">Ambient</option><option value="chilled">Chilled</option><option value="frozen">Frozen</option></Select></Field>
        {!f.id && numIn('onHand', 'Opening stock')}
        <div className="sm:col-span-2 lg:col-span-3"><Field label="Image URL (optional)"><Input type="url" placeholder="https://" value={f.imageUrl ?? ''} onChange={(e) => set('imageUrl', e.target.value)} /></Field></div>
      </div>
      {err && <p role="alert" className="mt-4 text-sm text-velvet">{err}</p>}
      <div className="mt-6 flex gap-3"><Button onClick={submit} disabled={save.isPending}>Save</Button><Button variant="ghost" onClick={onDone}>Cancel</Button></div>
    </SubPage>
  )
}
