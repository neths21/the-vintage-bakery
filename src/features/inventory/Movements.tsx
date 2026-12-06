import { Plus } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, InfoRow, Kpi, KpiRow, Loading, PageHeader, SubPage, Table } from '../../components/ui'
import { day, inr, num } from '../../lib/format'
import type { MovementType, StockMovement } from '../../types'
import { useIngredients, useMovements } from '../hooks'
import { StatusBadge } from './Ingredients'

export const MOVEMENT_LABELS: Record<MovementType, string> = {
  purchase: 'Stock received', production: 'Stock consumed', adjustment: 'Stock adjustment', wastage: 'Stock wastage',
}
const tone = (t: MovementType) => (t === 'purchase' ? 'ok' : t === 'wastage' ? 'bad' : 'neutral')
const newestFirst = (a: StockMovement, b: StockMovement) => b.at.localeCompare(a.at)

export default function Movements() {
  const { data, isLoading, isError } = useMovements()
  const ings = useIngredients().data ?? []
  const { can } = useAuth()
  const nav = useNavigate()
  if (isError) return <EmptyState title="Could not load stock movements" hint="Reload the page to try again." />
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Ledger" title="Stock movements">
        {can('movement:write') && <Link to="/movements/new"><Button><Plus size={16} /> Record stock movement</Button></Link>}
      </PageHeader>
      <Card>
        {data.length === 0 ? <EmptyState title="No movements yet" /> : (
          <Table head={['Date', 'Item', 'Type', 'Qty', 'Note', 'By']}>
            {[...data].sort(newestFirst).map((m) => {
              const i = ings.find((x) => x.id === m.ingredientId)
              return (
                <tr key={m.id} onClick={() => nav(`/movements/${m.id}`)} className="cursor-pointer hover:bg-peach/30">
                  <td className="whitespace-nowrap px-4 py-3">{day(m.at)}</td>
                  <td className="px-4 py-3 font-medium"><Link to={`/movements/${m.id}`} className="hover:underline">{i?.name ?? 'Unknown item'}</Link></td>
                  <td className="px-4 py-3"><Badge tone={tone(m.type)}>{MOVEMENT_LABELS[m.type]}</Badge></td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{m.qty > 0 ? '+' : ''}{num(m.qty)} {i?.unit}</td>
                  <td className="px-4 py-3 text-choc-500">{m.note}</td>
                  <td className="px-4 py-3 text-choc-500">{m.by}</td>
                </tr>
              )
            })}
          </Table>
        )}
      </Card>
    </>
  )
}

export function MovementDetail() {
  const { id } = useParams()
  const { can } = useAuth()
  const nav = useNavigate()
  const moves = useMovements()
  const ings = useIngredients()
  if (moves.isError || ings.isError) return <SubPage title="Stock movement" backTo="/movements" backLabel="Stock movements"><EmptyState title="Could not load this movement" hint="Reload the page to try again." /></SubPage>
  if (!moves.data || !ings.data) return <Loading />
  const m = moves.data.find((x) => x.id === id)
  if (!m) return <SubPage title="Movement not found" backTo="/movements" backLabel="Stock movements"><EmptyState title="This movement does not exist" /></SubPage>
  const item = ings.data.find((i) => i.id === m.ingredientId)
  const inbound = m.qty > 0
  const showCost = can('cost:view')
  const qtyText = `${inbound ? '+' : ''}${num(m.qty)} ${item?.unit ?? ''}`.trim()
  const related = moves.data.filter((x) => x.ingredientId === m.ingredientId && x.id !== m.id).sort(newestFirst).slice(0, 5)

  return (
    <SubPage bare title={`${MOVEMENT_LABELS[m.type]}: ${item?.name ?? 'Unknown item'}`} subtitle={`${day(m.at)} · recorded by ${m.by}`} backTo="/movements" backLabel="Back to Stock movements">
      <KpiRow>
        <Kpi label="Quantity" value={qtyText} tone={inbound ? 'fern' : 'choc'} sub={inbound ? 'Added to stock' : 'Removed from stock'} />
        <Kpi label="Type" value={MOVEMENT_LABELS[m.type]} />
        {showCost ? <Kpi label="Value" value={inr(Math.abs(m.qty) * m.unitCost)} sub={`${inr(m.unitCost)} per ${item?.unit ?? 'unit'}`} /> : <Kpi label="Direction" value={inbound ? 'Inbound' : 'Outbound'} />}
        <Kpi label="Date" value={day(m.at)} />
      </KpiRow>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Movement details">
          <InfoRow label="Item" value={item ? <Link to={`/inventory/${item.id}`} className="underline">{item.name}</Link> : 'Unknown item'} />
          <InfoRow label="Item code" value={item?.sku ?? 'n/a'} />
          <InfoRow label="Type" value={<Badge tone={tone(m.type)}>{MOVEMENT_LABELS[m.type]}</Badge>} />
          <InfoRow label="Quantity" value={qtyText} />
          {showCost && <InfoRow label="Unit cost" value={inr(m.unitCost)} />}
          <InfoRow label="Recorded by" value={m.by} />
          <InfoRow label="Note" value={m.note || 'None'} />
        </Card>
        <Card title="Item now">
          {item ? (
            <>
              <InfoRow label="On hand" value={`${num(item.onHand)} ${item.unit}`} />
              <InfoRow label="Reorder level" value={`${num(item.reorderLevel)} ${item.unit}`} />
              <InfoRow label="Status" value={<StatusBadge i={item} />} />
            </>
          ) : <p className="text-sm text-choc-500">This item no longer exists.</p>}
        </Card>
      </div>
      <div className="mt-4">
        <Card title={`Other movements for ${item?.name ?? 'this item'}`}>
          {related.length === 0 ? <p className="text-sm text-choc-500">No other movements.</p> : (
            <Table head={['Date', 'Type', 'Qty', 'Note']}>
              {related.map((r) => (
                <tr key={r.id} onClick={() => nav(`/movements/${r.id}`)} className="cursor-pointer hover:bg-peach/30">
                  <td className="whitespace-nowrap px-4 py-3 font-medium"><Link to={`/movements/${r.id}`} className="hover:underline">{day(r.at)}</Link></td>
                  <td className="px-4 py-3"><Badge tone={tone(r.type)}>{MOVEMENT_LABELS[r.type]}</Badge></td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{r.qty > 0 ? '+' : ''}{num(r.qty)} {item?.unit}</td>
                  <td className="px-4 py-3 text-choc-500">{r.note}</td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </SubPage>
  )
}
