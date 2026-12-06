import { format } from 'date-fns'
import { Cog, Flame, PackageCheck, Plus, Search, Snowflake, Wrench, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, ImageUpload, InfoRow, Input, Kpi, KpiRow, Loading, PageHeader, Select, SubPage, Table, ViewToggle, useView } from '../../components/ui'
import { day, inr } from '../../lib/format'
import { imageToDataUrl } from '../../lib/image'
import { EQUIPMENT_STATUS } from '../../lib/status'
import { api } from '../../services'
import { maintenanceSpend, nextServiceDue, serviceDaysLeft, serviceDue, serviceState } from '../../services/equipment'
import type { Equipment, EquipmentStatus, MaintenanceKind } from '../../types'
import { useCategories, useEquipment, useMaintenance, useSuppliers, useWrite } from '../hooks'

const ICONS: Record<string, LucideIcon> = { OVN: Flame, MIX: Cog, CHL: Snowflake, SEA: PackageCheck }
const KIND_LABEL: Record<MaintenanceKind, string> = { service: 'Service', repair: 'Repair', inspection: 'Inspection' }
const KIND_TONE = { service: 'ok', repair: 'bad', inspection: 'neutral' } as const

function MachineThumb({ item, code, size = 'sm' }: { item: Pick<Equipment, 'name' | 'imageUrl'>; code?: string; size?: 'sm' | 'lg' }) {
  const [broken, setBroken] = useState(false)
  const Icon = (code && ICONS[code]) || Wrench
  const box = size === 'lg' ? 'h-24 w-24 rounded-2xl' : 'h-10 w-10 rounded-lg'
  return item.imageUrl && !broken
    ? <img src={item.imageUrl} alt={item.name} loading="lazy" onError={() => setBroken(true)} className={`${box} shrink-0 object-cover`} />
    : <span className={`${box} grid shrink-0 place-items-center bg-peach/60 text-choc-500`} aria-hidden><Icon size={size === 'lg' ? 40 : 20} /></span>
}

/** Next service date with a badge when it is close or late. */
function ServiceCell({ e }: { e: Equipment }) {
  const state = serviceState(e)
  const left = serviceDaysLeft(e)
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="whitespace-nowrap tabular-nums">{day(nextServiceDue(e))}</span>
      {state === 'overdue' && <Badge tone="bad">{`Overdue ${Math.abs(left)}d`}</Badge>}
      {state === 'soon' && <Badge tone="warn">{left === 0 ? 'Due today' : `Due in ${left}d`}</Badge>}
    </span>
  )
}

export default function EquipmentList() {
  const eq = useEquipment()
  const cats = useCategories()
  const { can } = useAuth()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [view, setView] = useView('list')
  if (eq.isError || cats.isError) return <EmptyState title="Could not load equipment" hint="Reload the page to try again." />
  if (!eq.data || !cats.data) return <Loading />
  const typeOf = (e: Equipment) => cats.data.find((c) => c.id === e.categoryId)
  const rows = eq.data.filter((e) => (!q || `${e.name} ${e.code} ${e.location}`.toLowerCase().includes(q.toLowerCase())) && (!status || e.status === status))
  const showCost = can('cost:view')

  return (
    <>
      <PageHeader eyebrow="Production" title="Equipment">
        {can('equipment:write') && <Link to="/equipment/new"><Button><Plus size={16} /> Add equipment</Button></Link>}
      </PageHeader>
      <KpiRow>
        <Kpi label="Machines" value={String(eq.data.length)} sub="On the register" />
        <Kpi label="Running" value={String(eq.data.filter((e) => e.status === 'running').length)} tone="fern" sub="Available for production" />
        <Kpi label="Needs attention" value={String(eq.data.filter((e) => e.status !== 'running').length)} tone="amber" sub="Under maintenance or out of service" />
        <Kpi label="Service due" value={String(serviceDue(eq.data).length)} tone="velvet" sub="Due within 7 days or overdue" />
      </KpiRow>
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-sand p-4">
          <div className="relative min-w-52 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-choc-500" />
            <Input aria-label="Search" placeholder="Search name, code or location" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
          </div>
          <div className="w-full sm:w-56">
            <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {(Object.keys(EQUIPMENT_STATUS) as EquipmentStatus[]).map((s) => <option key={s} value={s}>{EQUIPMENT_STATUS[s].label}</option>)}
            </Select>
          </div>
          <ViewToggle value={view} onChange={setView} />
        </div>
        {rows.length === 0 ? <EmptyState title="No equipment matches" hint={eq.data.length === 0 ? 'Add the first machine to start the register.' : undefined} /> : view === 'grid' ? (
          <ul className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4">
            {rows.map((e) => (
              <li key={e.id}>
                <Link to={`/equipment/${e.id}`} className="flex h-full flex-col gap-3 rounded-2xl border border-sand bg-white p-4 transition hover:shadow-md motion-reduce:transition-none">
                  <div className="flex items-start justify-between gap-2">
                    <MachineThumb item={e} code={typeOf(e)?.code} size="lg" />
                    <Badge tone={EQUIPMENT_STATUS[e.status].tone}>{EQUIPMENT_STATUS[e.status].label}</Badge>
                  </div>
                  <div>
                    <div className="font-medium">{e.name}</div>
                    <div className="text-xs text-choc-500">{e.code} · {typeOf(e)?.name} · {e.location}</div>
                  </div>
                  <div className="mt-auto"><div className="eyebrow">Next service</div><ServiceCell e={e} /></div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Table head={['Machine', 'Type', 'Location', 'Status', 'Next service', ...(showCost ? ['Purchase cost'] : [])]}>
            {rows.map((e) => (
              <tr key={e.id} onClick={() => nav(`/equipment/${e.id}`)} className="cursor-pointer hover:bg-peach/30">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <MachineThumb item={e} code={typeOf(e)?.code} />
                    <div><Link to={`/equipment/${e.id}`} className="font-medium hover:underline">{e.name}</Link><div className="text-xs text-choc-500">{e.code}</div></div>
                  </div>
                </td>
                <td className="px-4 py-3">{typeOf(e)?.name}</td>
                <td className="px-4 py-3">{e.location}</td>
                <td className="px-4 py-3"><Badge tone={EQUIPMENT_STATUS[e.status].tone}>{EQUIPMENT_STATUS[e.status].label}</Badge></td>
                <td className="px-4 py-3"><ServiceCell e={e} /></td>
                {showCost && <td className="whitespace-nowrap px-4 py-3 tabular-nums">{inr(e.purchaseCost)}</td>}
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

export function EquipmentDetail() {
  const { id } = useParams()
  const { can } = useAuth()
  const eq = useEquipment()
  const logs = useMaintenance()
  const cats = useCategories()
  const sups = useSuppliers()
  if (eq.isError || logs.isError) return <SubPage title="Equipment" backTo="/equipment" backLabel="Equipment"><EmptyState title="Could not load this machine" hint="Reload the page to try again." /></SubPage>
  if (!eq.data || !logs.data || !cats.data || !sups.data) return <Loading />
  const e = eq.data.find((x) => x.id === id)
  if (!e) return <SubPage title="Equipment not found" backTo="/equipment" backLabel="Equipment"><EmptyState title="This machine does not exist" /></SubPage>
  const type = cats.data.find((c) => c.id === e.categoryId)
  const supplier = sups.data.find((s) => s.id === e.supplierId)
  const history = logs.data.filter((l) => l.equipmentId === e.id).sort((a, b) => b.at.localeCompare(a.at))
  const showCost = can('cost:view')
  const left = serviceDaysLeft(e)
  const state = serviceState(e)
  const nextSub = state === 'overdue' ? `Overdue by ${Math.abs(left)} days` : left === 0 ? 'Due today' : `In ${left} days`

  const actions = (
    <>
      {can('maintenance:log') && <Link to={`/equipment/${e.id}/maintenance/new`}><Button variant="ghost">Log maintenance</Button></Link>}
      {can('equipment:write') && <Link to={`/equipment/${e.id}/edit`}><Button>Edit equipment</Button></Link>}
    </>
  )
  return (
    <SubPage bare title={e.name} subtitle={`${e.code} · ${type?.name ?? ''} · ${e.location}`} backTo="/equipment" backLabel="Equipment" actions={actions} deletePath={can('equipment:write') ? `/equipment/${e.id}/delete` : undefined}>
      <KpiRow>
        <Kpi label="Status" value={EQUIPMENT_STATUS[e.status].label} tone={e.status === 'running' ? 'fern' : e.status === 'maintenance' ? 'amber' : 'velvet'} />
        <Kpi label="Next service" value={day(nextServiceDue(e))} tone={state === 'overdue' ? 'velvet' : state === 'soon' ? 'amber' : 'choc'} sub={nextSub} />
        <Kpi label="Last service" value={day(e.lastServiceAt)} sub={`Every ${e.serviceEveryDays} days`} />
        {showCost ? <Kpi label="Maintenance spend" value={inr(maintenanceSpend(history))} sub={`${history.length} ${history.length === 1 ? 'entry' : 'entries'}`} /> : <Kpi label="Log entries" value={String(history.length)} />}
      </KpiRow>
      <div className="grid gap-4 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <Card title="Machine details">
          <div className="mb-3"><MachineThumb item={e} code={type?.code} size="lg" /></div>
          <InfoRow label="Code" value={e.code} />
          <InfoRow label="Type" value={type?.name ?? 'n/a'} />
          <InfoRow label="Location" value={e.location} />
          <InfoRow label="Status" value={<Badge tone={EQUIPMENT_STATUS[e.status].tone}>{EQUIPMENT_STATUS[e.status].label}</Badge>} />
          <InfoRow label="Supplier" value={supplier?.name ?? 'n/a'} />
          <InfoRow label="Purchased" value={day(e.purchasedAt)} />
          {showCost && <InfoRow label="Purchase cost" value={inr(e.purchaseCost)} />}
        </Card>
        <Card title="Maintenance history" actions={can('maintenance:log') ? <Link to={`/equipment/${e.id}/maintenance/new`} className="text-xs underline">Log maintenance</Link> : undefined}>
          {history.length === 0 ? <p className="text-sm text-choc-500">No maintenance recorded yet.</p> : (
            <Table head={['Date', 'Type', ...(showCost ? ['Cost'] : []), 'Note', 'By']}>
              {history.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{day(l.at)}</td>
                  <td className="px-4 py-3"><Badge tone={KIND_TONE[l.kind]}>{KIND_LABEL[l.kind]}</Badge></td>
                  {showCost && <td className="whitespace-nowrap px-4 py-3 tabular-nums">{inr(l.cost)}</td>}
                  <td className="px-4 py-3 text-choc-500">{l.note || 'None'}</td>
                  <td className="px-4 py-3 text-choc-500">{l.by}</td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </SubPage>
  )
}

export function EquipmentForm() {
  const { id } = useParams()
  const eq = useEquipment()
  const cats = useCategories()
  const sups = useSuppliers()
  if (!eq.data || !cats.data || !sups.data) return <Loading />
  const existing = id ? eq.data.find((x) => x.id === id) : undefined
  if (id && !existing) return <SubPage title="Equipment not found" backTo="/equipment" backLabel="Equipment"><EmptyState title="This machine does not exist" /></SubPage>
  return <EquipmentFields key={id ?? 'new'} initial={existing} types={cats.data.filter((c) => c.scope === 'equipment')} sups={sups.data} />
}

function EquipmentFields({ initial, types, sups }: { initial?: Equipment; types: { id: string; name: string; code: string }[]; sups: { id: string; name: string }[] }) {
  const nav = useNavigate()
  const { can } = useAuth()
  const today = format(new Date(), 'yyyy-MM-dd')
  const [f, setF] = useState<Partial<Equipment>>(initial ?? { status: 'running', serviceEveryDays: 90, purchaseCost: 0, purchasedAt: today, lastServiceAt: today })
  const [err, setErr] = useState('')
  const done = (r: Equipment) => nav(`/equipment/${r.id}`)
  const save = useWrite(api.saveEquipment, done)
  const set = <K extends keyof Equipment>(k: K, v: Equipment[K]) => setF({ ...f, [k]: v })
  const typeCode = types.find((t) => t.id === f.categoryId)?.code
  const submit = () => {
    if (!f.name?.trim() || !f.categoryId || !f.location?.trim()) return setErr('Name, type and location are required')
    if (!f.serviceEveryDays || f.serviceEveryDays <= 0) return setErr('Service interval must be above zero days')
    setErr('')
    save.mutate({ supplierId: '', purchaseCost: 0, ...f } as Omit<Equipment, 'id' | 'code'> & { id?: string }, { onError: (e) => setErr(e.message) })
  }
  return (
    <SubPage title={f.id ? 'Edit equipment' : 'Add equipment'} eyebrow={initial ? initial.name : 'New machine'} backTo={f.id ? `/equipment/${f.id}` : '/equipment'} backLabel={f.id ? 'Equipment details' : 'Equipment'} deletePath={f.id ? `/equipment/${f.id}/delete` : undefined}>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2"><Field label="Name"><Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} /></Field></div>
        <Field label="Machine code"><Input value={initial?.code ?? ''} readOnly aria-readonly="true" placeholder="Assigned on save, like MCH-007" className="bg-peach/30" /></Field>
        <Field label="Type"><Select value={f.categoryId ?? ''} onChange={(e) => set('categoryId', e.target.value)}>
          <option value="">Select…</option>{types.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}</Select></Field>
        <Field label="Location"><Input value={f.location ?? ''} placeholder="e.g. Main kitchen" onChange={(e) => set('location', e.target.value)} /></Field>
        <Field label="Status"><Select value={f.status} onChange={(e) => set('status', e.target.value as EquipmentStatus)}>
          {(Object.keys(EQUIPMENT_STATUS) as EquipmentStatus[]).map((s) => <option key={s} value={s}>{EQUIPMENT_STATUS[s].label}</option>)}</Select></Field>
        <Field label="Supplier"><Select value={f.supplierId ?? ''} onChange={(e) => set('supplierId', e.target.value)}>
          <option value="">None</option>{sups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        <Field label="Purchased on"><Input type="date" max={today} value={f.purchasedAt ?? ''} onChange={(e) => set('purchasedAt', e.target.value)} /></Field>
        {can('cost:view') && <Field label="Purchase cost (₹)"><Input type="number" min={0} step="any" value={f.purchaseCost ?? ''} onChange={(e) => set('purchaseCost', Number(e.target.value))} /></Field>}
        <Field label="Service every (days)"><Input type="number" min={1} step={1} value={f.serviceEveryDays ?? ''} onChange={(e) => set('serviceEveryDays', Number(e.target.value))} /></Field>
        {!initial && <Field label="Last serviced on"><Input type="date" max={today} value={f.lastServiceAt ?? ''} onChange={(e) => set('lastServiceAt', e.target.value)} /></Field>}
        <div className="sm:col-span-2 lg:col-span-3">
          <ImageUpload hasImage={!!f.imageUrl} hint="JPG, PNG or WebP. Without a photo, an icon for the machine type is used."
            preview={<MachineThumb item={{ name: f.name || 'New machine', imageUrl: f.imageUrl }} code={typeCode} size="lg" />}
            onPick={async (file) => set('imageUrl', await imageToDataUrl(file))} onRemove={() => set('imageUrl', undefined)} />
        </div>
      </div>
      {err && <p role="alert" className="mt-4 text-sm text-velvet">{err}</p>}
      <div className="mt-6 flex gap-3"><Button onClick={submit} disabled={save.isPending}>Save</Button><Button variant="ghost" onClick={() => nav(f.id ? `/equipment/${f.id}` : '/equipment')}>Cancel</Button></div>
    </SubPage>
  )
}

export function MaintenanceForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const { can, user } = useAuth()
  const eq = useEquipment()
  const today = format(new Date(), 'yyyy-MM-dd')
  const [f, setF] = useState({ kind: 'service' as MaintenanceKind, at: today, cost: '', note: '' })
  const [errs, setErrs] = useState<{ at?: string; cost?: string; note?: string }>({})
  const [serverErr, setServerErr] = useState('')
  const save = useWrite(api.logMaintenance, () => nav(`/equipment/${id}`))
  if (!eq.data) return <Loading />
  const e = eq.data.find((x) => x.id === id)
  if (!e) return <SubPage title="Equipment not found" backTo="/equipment" backLabel="Equipment"><EmptyState title="This machine does not exist" /></SubPage>
  const showCost = can('cost:view')

  const submit = () => {
    const next: typeof errs = {}
    if (!f.at) next.at = 'Enter the date.'
    else if (f.at > today) next.at = 'The date cannot be in the future.'
    if (showCost && f.cost.trim() !== '' && !(Number(f.cost) >= 0)) next.cost = 'Cost cannot be negative.'
    if (f.kind === 'repair' && !f.note.trim()) next.note = 'Describe the repair.'
    setErrs(next); setServerErr('')
    if (Object.keys(next).length) return
    save.mutate({ equipmentId: e.id, kind: f.kind, at: f.at, cost: Number(f.cost) || 0, note: f.note, by: user?.name ?? 'Unknown' }, { onError: (er) => setServerErr(er.message) })
  }
  const state = serviceState(e)
  return (
    <SubPage title="Log maintenance" eyebrow={e.name} backTo={`/equipment/${e.id}`} backLabel="Equipment details"
      aside={
        <Card title="Machine">
          <InfoRow label="Code" value={e.code} />
          <InfoRow label="Status" value={<Badge tone={EQUIPMENT_STATUS[e.status].tone}>{EQUIPMENT_STATUS[e.status].label}</Badge>} />
          <InfoRow label="Last service" value={day(e.lastServiceAt)} />
          <InfoRow label="Next due" value={<span className="flex items-center gap-2">{day(nextServiceDue(e))}{state !== 'ok' && <Badge tone={state === 'overdue' ? 'bad' : 'warn'}>{state === 'overdue' ? 'Overdue' : 'Soon'}</Badge>}</span>} />
          <p className="mt-3 text-xs text-choc-500">A service resets the next due date. Repairs and inspections do not.</p>
        </Card>
      }>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Type"><Select value={f.kind} onChange={(ev) => { setF({ ...f, kind: ev.target.value as MaintenanceKind }); setErrs({}) }}>
          {(Object.keys(KIND_LABEL) as MaintenanceKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</Select></Field>
        <Field label="Date" error={errs.at}><Input type="date" max={today} value={f.at} aria-invalid={!!errs.at} onChange={(ev) => setF({ ...f, at: ev.target.value })} /></Field>
        {showCost && <Field label="Cost (₹)" error={errs.cost}><Input type="number" min={0} step="any" inputMode="decimal" value={f.cost} aria-invalid={!!errs.cost} onChange={(ev) => setF({ ...f, cost: ev.target.value })} /></Field>}
        <div className="sm:col-span-2"><Field label={f.kind === 'repair' ? 'What was repaired' : 'Notes (optional)'} error={errs.note}>
          <Input value={f.note} aria-invalid={!!errs.note} placeholder="e.g. Replaced door gasket" onChange={(ev) => setF({ ...f, note: ev.target.value })} /></Field></div>
      </div>
      {serverErr && <p role="alert" className="mt-4 text-sm text-velvet">{serverErr}</p>}
      <div className="mt-6 flex gap-3"><Button onClick={submit} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save entry'}</Button><Button variant="ghost" onClick={() => nav(`/equipment/${e.id}`)}>Cancel</Button></div>
    </SubPage>
  )
}
