import { AlertTriangle, ClipboardList, Hourglass, PackageX, Wallet, type LucideIcon } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAuth } from '../../app/AuthContext'
import { ROLE_LABELS } from '../../lib/permissions'
import type { Role } from '../../types'
import { Badge, Button, Card, EmptyState, Loading, PageHeader, Table } from '../../components/ui'
import { day, inr, inrCompact, num } from '../../lib/format'
import { expiredLots, expiringSoonLots, expiryState, lotDaysLeft, stockStatus, stockValue } from '../../services/stock'
import { ServiceDueTable } from '../equipment/ServiceDue'
import { useBatches, useCategories, useEquipment, useIngredients, useMovements, usePOs } from '../hooks'
import { buildActivity, RANGES, type Bucket, type Range } from './activity'

const HEADINGS: Record<Role, { title: string; tagline: string }> = {
  owner: { title: 'Executive Dashboard', tagline: 'Stock, purchasing and spend across the bakery' },
  store: { title: 'Inventory Dashboard', tagline: 'Stock levels, reorders and expiry' },
  kitchen: { title: 'Kitchen Dashboard', tagline: 'Ingredients ready for production' },
  sales: { title: 'Sales & Accounts Dashboard', tagline: 'Purchasing and stock position' },
  viewer: { title: 'Overview Dashboard', tagline: 'Read-only view of the bakery' },
}

const COLOR = { inbound: '#1f7a4a', outbound: '#b3262b', bar: '#6b3e22', grid: '#e3d2bf', axis: '#8a6b55' }
const AXIS = { tick: { fontSize: 11, fill: COLOR.axis }, stroke: COLOR.axis, tickLine: false } as const

function Kpi({ icon: Icon, label, value, hint, tone = 'text-choc-500', to }: { icon: LucideIcon; label: string; value: string; hint: string; tone?: string; to?: string }) {
  const body = (
    <Card className={`h-full p-5 ${to ? 'transition-shadow hover:shadow-md motion-reduce:transition-none' : ''}`}>
      <div className="flex items-center justify-between gap-2"><span className="eyebrow">{label}</span><Icon size={18} className={tone} aria-hidden /></div>
      <div className="mt-2 font-display text-3xl font-bold leading-tight tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-choc-500">{hint}</div>
    </Card>
  )
  return to ? <Link to={to} className="block h-full rounded-2xl" aria-label={`${label}: ${value}. ${hint}`}>{body}</Link> : body
}

function Section({ title, sub, actions, children, flush }: { title: string; sub?: string; actions?: ReactNode; children: ReactNode; flush?: boolean }) {
  return (
    <Card className="flex h-full min-w-0 flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2 px-5 pb-3 pt-5">
        <div><h2 className="font-display text-lg font-bold leading-tight">{title}</h2>{sub && <p className="mt-0.5 text-xs text-choc-500">{sub}</p>}</div>
        {actions}
      </div>
      <div className={flush ? 'flex-1' : 'flex-1 px-5 pb-5'}>{children}</div>
    </Card>
  )
}

function RangeToggle({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return (
    <div className="inline-flex overflow-hidden rounded-full border border-sand" role="group" aria-label="Date range">
      {RANGES.map((r) => (
        <button key={r} onClick={() => onChange(r)} aria-pressed={value === r}
          className={`px-3 py-1 text-xs font-semibold transition motion-reduce:transition-none ${value === r ? 'bg-choc text-cream' : 'bg-white text-choc-500 hover:bg-peach/40'}`}>{r} days</button>
      ))}
    </div>
  )
}

function ActivityTooltip({ active, payload, showCost }: { active?: boolean; payload?: { payload: Bucket }[]; showCost: boolean }) {
  if (!active || !payload?.length) return null
  const b = payload[0].payload
  const row = (name: string, color: string, count: number, value: number, lines: string[]) => (
    <div className="mt-2">
      <div className="flex items-center gap-1.5 font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{name}: {count} movement{count === 1 ? '' : 's'}{showCost && count > 0 ? ` · ${inr(value)}` : ''}</div>
      {lines.slice(0, 4).map((l, i) => <div key={i} className="pl-3.5 text-choc-500">{l}</div>)}
      {lines.length > 4 && <div className="pl-3.5 text-choc-500">and {lines.length - 4} more</div>}
    </div>
  )
  return (
    <div className="max-w-xs rounded-xl border border-sand bg-white p-3 text-xs shadow-lg">
      <div className="font-bold">{b.title}</div>
      {row('Inbound', COLOR.inbound, b.inCount, b.inValue, b.inLines)}
      {row('Outbound', COLOR.outbound, b.outCount, b.outValue, b.outLines)}
    </div>
  )
}

/** Wrap a category name onto at most two short lines for the x axis. */
function CategoryTick({ x = 0, y = 0, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const words = (payload?.value ?? '').split(' ')
  const lines: string[] = ['']
  for (const w of words) {
    const cur = lines[lines.length - 1]
    if (cur && (cur + ' ' + w).length > 12 && lines.length < 2) lines.push(w)
    else lines[lines.length - 1] = cur ? `${cur} ${w}` : w
  }
  return (
    <g transform={`translate(${x},${y + 10})`}>
      <text textAnchor="middle" fontSize={11} fill={COLOR.axis}>{lines.map((l, i) => <tspan key={i} x={0} dy={i === 0 ? 0 : 13}>{l.length > 14 ? `${l.slice(0, 13)}…` : l}</tspan>)}</text>
    </g>
  )
}

export default function Dashboard() {
  const ings = useIngredients(), batches = useBatches(), moves = useMovements(), pos = usePOs(), cats = useCategories(), machines = useEquipment()
  const { can, user } = useAuth()
  const nav = useNavigate()
  const [range, setRange] = useState<Range>(30)
  const showCost = can('cost:view')

  const activity = useMemo(() => buildActivity(moves.data ?? [], ings.data ?? [], range), [moves.data, ings.data, range])

  const failed = ings.isError || batches.isError || moves.isError || pos.isError || cats.isError
  if (failed) return <EmptyState title="Could not load the dashboard" hint="Reload the page to try again." />
  if (!ings.data || !batches.data || !moves.data || !pos.data || !cats.data) return <Loading />

  const needsReorder = ings.data.filter((i) => stockStatus(i) !== 'ok')
  const outOfStock = ings.data.filter((i) => stockStatus(i) === 'out')
  const expiringLots = expiringSoonLots(batches.data)
  const expired = expiredLots(batches.data)
  const useFirst = [...expired, ...expiringLots].sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
  const openPOs = pos.data.filter((p) => p.status === 'draft' || p.status === 'approved')
  const byCat = cats.data
    .map((c) => {
      const items = ings.data.filter((i) => i.categoryId === c.id)
      return { name: c.name, value: showCost ? Math.round(stockValue(items)) : items.length, items: items.length }
    })
    .filter((c) => c.items > 0)
  const reorderRows = [...needsReorder]
    .sort((a, b) => Number(stockStatus(b) === 'out') - Number(stockStatus(a) === 'out') || (b.reorderLevel - b.onHand) / b.reorderLevel - (a.reorderLevel - a.onHand) / a.reorderLevel)
    .slice(0, 8)
  const canSeePOs = can('po:write')
  const head = HEADINGS[user!.role]
  const inKey = showCost ? 'inValue' : 'inCount'
  const outKey = showCost ? 'outValue' : 'outCount'

  return (
    <div className="space-y-4">
      <PageHeader title={head.title} subtitle={`${ROLE_LABELS[user!.role]} · ${head.tagline} · ${ings.data.length} tracked items`}>
        {can('movement:write') && <Link to="/movements/new"><Button>Record Stock Movement</Button></Link>}
        {canSeePOs && <Link to="/purchase-orders/new"><Button variant="ghost">New Purchase Order</Button></Link>}
      </PageHeader>

      <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {showCost
          ? <Kpi icon={Wallet} label="Stock value" value={inr(stockValue(ings.data))} hint={`${ings.data.length} tracked items`} to="/inventory" />
          : <Kpi icon={Wallet} label="Tracked items" value={String(ings.data.length)} hint="Cost data restricted for your role" to="/inventory" />}
        <Kpi icon={AlertTriangle} tone="text-velvet" label="Needs reorder" value={String(needsReorder.length)} hint={`Below reorder level, ${outOfStock.length} out of stock`} to="/inventory?filter=reorder" />
        <Kpi icon={Hourglass} tone="text-amber" label="Expiring within 7 days" value={String(expiringLots.length)} hint={`Batches with stock${expired.length ? `, plus ${expired.length} already expired` : ''}`} to="/inventory?filter=expiring" />
        {canSeePOs
          ? <Kpi icon={ClipboardList} label="Open purchase orders" value={String(openPOs.length)} hint="Draft or approved" to="/purchase-orders" />
          : <Kpi icon={PackageX} tone="text-velvet" label="Out of stock" value={String(outOfStock.length)} hint="Cannot be used in production" to="/inventory?filter=out" />}
      </div>

      <div className="grid items-stretch gap-4 xl:grid-cols-2">
        <Section title="Stock activity" sub={showCost ? 'Value of inbound and outbound movements' : 'Number of inbound and outbound movements'} actions={<RangeToggle value={range} onChange={setRange} />}>
          {activity.total === 0 ? (
            <div className="grid h-64 place-items-center text-center">
              <div>
                <div className="font-display text-lg">No stock movements in the last {range} days</div>
                <p className="mt-1 text-sm text-choc-500">Movements appear here once stock is received, used or written off.</p>
                {can('movement:write') && <Link to="/movements/new" className="mt-3 inline-block text-sm underline">Record a movement</Link>}
              </div>
            </div>
          ) : (
            <div className="h-64" role="img" aria-label={`Bar chart of inbound and outbound stock movements over the last ${range} days`}>
              <ResponsiveContainer>
                <BarChart data={activity.buckets} barGap={1} barCategoryGap="8%" margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={COLOR.grid} vertical={false} />
                  <XAxis dataKey="label" {...AXIS} interval="preserveStartEnd" minTickGap={18} />
                  <YAxis {...AXIS} axisLine={false} allowDecimals={false} width={showCost ? 52 : 30} tickFormatter={(v: number) => (showCost ? inrCompact(v) : String(v))} />
                  <Tooltip content={<ActivityTooltip showCost={showCost} />} cursor={{ fill: 'rgba(74,42,21,0.06)' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey={inKey} name="Inbound" fill={COLOR.inbound} radius={[3, 3, 0, 0]} />
                  <Bar dataKey={outKey} name="Outbound" fill={COLOR.outbound} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Section>

        <Section title={showCost ? 'Stock value by category' : 'Items by category'} sub={showCost ? 'Current quantity x cost, in Indian rupees' : 'Number of tracked items'}>
          {byCat.length === 0 ? (
            <div className="grid h-64 place-items-center text-sm text-choc-500">No inventory items yet.</div>
          ) : (
            <div className="overflow-x-auto"><div className="h-64 min-w-[420px]" role="img" aria-label="Bar chart of stock value by category">
              <ResponsiveContainer>
                <BarChart data={byCat} barCategoryGap="28%" margin={{ top: 4, right: 4, left: 0, bottom: 14 }}>
                  <CartesianGrid stroke={COLOR.grid} vertical={false} />
                  <XAxis dataKey="name" {...AXIS} interval={0} tick={<CategoryTick />} height={44} />
                  <YAxis {...AXIS} axisLine={false} allowDecimals={false} width={showCost ? 52 : 30} tickFormatter={(v: number) => (showCost ? inrCompact(v) : String(v))} />
                  <Tooltip cursor={{ fill: 'rgba(74,42,21,0.06)' }} formatter={(v) => [showCost ? inr(Number(v)) : String(v), showCost ? 'Stock value' : 'Items']} contentStyle={{ borderRadius: 12, border: '1px solid #e3d2bf', fontSize: 12 }} />
                  <Bar dataKey="value" fill={COLOR.bar} radius={[4, 4, 0, 0]} maxBarSize={56} />
                </BarChart>
              </ResponsiveContainer>
            </div></div>
          )}
        </Section>
      </div>

      <div className="grid items-stretch gap-4 2xl:grid-cols-2">
        <Section flush title="Reorder list" actions={<Link to="/alerts" className="text-sm underline">View all reorder alerts</Link>}>
          {reorderRows.length === 0 ? <EmptyState title="Everything is stocked" hint="No item is below its reorder level." /> : (
            <Table compact head={['Ingredient', 'Available', 'Reorder at', 'Needed', 'Status']}>
              {reorderRows.map((i) => (
                <tr key={i.id} onClick={() => nav(`/inventory/${i.id}`)} className="cursor-pointer hover:bg-peach/30">
                  <td className="min-w-36 px-4 py-3 font-medium"><Link to={`/inventory/${i.id}`} className="hover:underline">{i.name}</Link></td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{num(i.onHand)} {i.unit}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{num(i.reorderLevel)} {i.unit}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">+{num(i.reorderLevel - i.onHand)} {i.unit}</td>
                  <td className="px-4 py-3"><Badge tone={stockStatus(i) === 'out' ? 'bad' : 'warn'}>{stockStatus(i) === 'out' ? 'Out of stock' : 'Low'}</Badge></td>
                </tr>
              ))}
            </Table>
          )}
        </Section>

        <Section flush title="Use first: expiring soon" actions={expired.length > 0 ? <Badge tone="bad">{expired.length} expired</Badge> : undefined}>
          {useFirst.length === 0 ? <EmptyState title="Nothing expiring this week" hint="No batch with stock expires in the next 7 days." /> : (
            <Table compact head={['Ingredient', 'Batch', 'Remaining', 'Expires', 'Days left']}>
              {useFirst.slice(0, 8).map((b) => {
                const i = ings.data.find((x) => x.id === b.ingredientId)
                const left = lotDaysLeft(b)
                const state = expiryState(left)
                return (
                  <tr key={b.id} onClick={() => i && nav(`/inventory/${i.id}`)} className="cursor-pointer hover:bg-peach/30">
                    <td className="min-w-36 px-4 py-3 font-medium">{i && <Link to={`/inventory/${i.id}`} className="hover:underline">{i.name}</Link>}</td>
                    <td className="whitespace-nowrap px-4 py-3">{b.lotNo}</td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">{num(b.qty)} {i?.unit}</td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">{day(b.expiresAt)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={state === 'expired' || left <= 2 ? 'bad' : 'warn'}>{state === 'expired' ? `Expired ${Math.abs(left)}d ago` : left === 0 ? 'Today' : `${left}d left`}</Badge>
                    </td>
                  </tr>
                )
              })}
            </Table>
          )}
        </Section>
      </div>

      {can('equipment:read') && machines.data && (
        <Section flush title="Equipment service" actions={<Link to="/equipment" className="text-sm underline">All equipment</Link>}>
          <ServiceDueTable machines={machines.data} />
        </Section>
      )}
    </div>
  )
}
