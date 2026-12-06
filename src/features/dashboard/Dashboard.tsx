import { eachDayOfInterval, format, subDays } from 'date-fns'
import { AlertTriangle, ClipboardList, Hourglass, Wallet } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, Loading, PageHeader } from '../../components/ui'
import { daysUntil, inr, num } from '../../lib/format'
import { stockStatus, stockValue } from '../../services/stock'
import { useBatches, useCategories, useIngredients, useMovements, usePOs } from '../hooks'
import { MovementForm } from '../inventory/Ingredients'

const C = { in: '#1f7a4a', out: '#b3262b', bar: '#6b3e22' }

function Kpi({ icon, label, value, hint, tone }: { icon: ReactNode; label: string; value: string; hint: string; tone?: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between"><span className="eyebrow">{label}</span><span className={tone ?? 'text-choc-500'}>{icon}</span></div>
      <div className="mt-2 font-display text-3xl font-bold tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-choc-500">{hint}</div>
    </Card>
  )
}

export default function Dashboard() {
  const ings = useIngredients(), batches = useBatches(), moves = useMovements(), pos = usePOs(), cats = useCategories()
  const { can } = useAuth()
  const [log, setLog] = useState(false)
  const showCost = can('cost:view')

  const trend = useMemo(() => {
    const days = eachDayOfInterval({ start: subDays(new Date(), 29), end: new Date() })
    const m = moves.data ?? []
    return days.map((d) => {
      const k = format(d, 'yyyy-MM-dd')
      const todays = m.filter((x) => x.at === k)
      return { d: format(d, 'd MMM'), In: todays.filter((x) => x.qty > 0).length, Out: todays.filter((x) => x.qty < 0).length }
    })
  }, [moves.data])

  if (!ings.data || !batches.data || !moves.data || !pos.data || !cats.data) return <Loading />
  const low = ings.data.filter((i) => stockStatus(i) !== 'ok')
  const expiring = batches.data.filter((b) => b.qty > 0 && daysUntil(b.expiresAt) <= 7).sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
  const openPOs = pos.data.filter((p) => p.status === 'draft' || p.status === 'approved')
  const byCat = cats.data.map((c) => {
    const items = ings.data.filter((i) => i.categoryId === c.id)
    return { name: c.name.split(' ')[0], value: showCost ? Math.round(stockValue(items)) : items.length }
  })

  return (
    <>
      <PageHeader eyebrow="Today at the bakery" title="Dashboard">
        {can('movement:write') && <Button onClick={() => setLog(true)}>Log wastage / usage</Button>}
        {can('po:write') && <Link to="/purchase-orders"><Button variant="ghost">New PO</Button></Link>}
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {showCost
          ? <Kpi icon={<Wallet size={18} />} label="Stock value" value={inr(stockValue(ings.data))} hint={`${ings.data.length} tracked items`} />
          : <Kpi icon={<Wallet size={18} />} label="Tracked items" value={String(ings.data.length)} hint="Cost data restricted for your role" />}
        <Kpi icon={<AlertTriangle size={18} />} tone="text-velvet" label="Needs reorder" value={String(low.length)} hint="Below reorder level or out" />
        <Kpi icon={<Hourglass size={18} />} tone="text-amber" label="Expiring ≤ 7 days" value={String(expiring.length)} hint="Lots to use first" />
        <Kpi icon={<ClipboardList size={18} />} label="Open POs" value={String(openPOs.length)} hint="Draft or approved" />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">Stock activity · last 30 days</h2>
          <p className="mb-3 text-xs text-choc-500">Number of inbound vs outbound movements per day</p>
          <div className="h-64" role="img" aria-label="Line chart of inbound and outbound stock movements per day">
            <ResponsiveContainer><LineChart data={trend}>
              <CartesianGrid stroke="#e3d2bf" vertical={false} />
              <XAxis dataKey="d" tick={{ fontSize: 11 }} interval={4} stroke="#8a6b55" />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#8a6b55" width={28} />
              <Tooltip /><Legend />
              <Line type="monotone" dataKey="In" stroke={C.in} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Out" stroke={C.out} strokeWidth={2} dot={false} />
            </LineChart></ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">{showCost ? 'Stock value by category' : 'Items by category'}</h2>
          <p className="mb-3 text-xs text-choc-500">{showCost ? 'Indian rupees' : 'Count of tracked items'}</p>
          <div className="h-64" role="img" aria-label="Bar chart by category">
            <ResponsiveContainer><BarChart data={byCat}>
              <CartesianGrid stroke="#e3d2bf" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#8a6b55" />
              <YAxis tick={{ fontSize: 11 }} stroke="#8a6b55" width={48} />
              <Tooltip formatter={(v) => (showCost ? inr(Number(v)) : v)} />
              <Bar dataKey="value" fill={C.bar} radius={[6, 6, 0, 0]} />
            </BarChart></ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-lg font-bold">Reorder list</h2><Link to="/alerts" className="text-sm underline">All alerts</Link></div>
          {low.length === 0 ? <p className="text-sm text-choc-500">Everything is stocked.</p> : (
            <ul className="space-y-2 text-sm">{low.map((i) => (
              <li key={i.id} className="flex items-center justify-between"><span>{i.name}</span>
                <span className="flex items-center gap-2 tabular-nums">{num(i.onHand)} / {num(i.reorderLevel)} {i.unit}
                  <Badge tone={stockStatus(i) === 'out' ? 'bad' : 'warn'}>{stockStatus(i) === 'out' ? 'out' : 'low'}</Badge></span></li>
            ))}</ul>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 font-display text-lg font-bold">Use first · expiring soon</h2>
          {expiring.length === 0 ? <p className="text-sm text-choc-500">Nothing expiring this week.</p> : (
            <ul className="space-y-2 text-sm">{expiring.map((b) => (
              <li key={b.id} className="flex items-center justify-between"><span>{ings.data.find((i) => i.id === b.ingredientId)?.name} · {b.lotNo}</span>
                <Badge tone="warn">{Math.max(0, daysUntil(b.expiresAt))}d left</Badge></li>
            ))}</ul>
          )}
        </Card>
      </div>
      {log && <MovementForm onClose={() => setLog(false)} />}
    </>
  )
}
