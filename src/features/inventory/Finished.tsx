import { CakeSlice } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, InfoRow, Kpi, KpiRow, Loading, PageHeader, SubPage, Table, ViewToggle, useView } from '../../components/ui'
import { day, daysUntil, inr, num } from '../../lib/format'
import { ORDER_STATUS, RUN_STATUS } from '../../lib/status'
import { productDemand } from '../../services/orders'
import { batchesPossible, costPerUnit, lineCost, marginPct } from '../../services/recipes'
import { withUsableStock } from '../../services/stock'
import type { FinishedProduct } from '../../types'
import { useBatches, useCustomers, useFinished, useIngredients, useOrders, useProductionRuns, useRecipes } from '../hooks'

function Photo({ p, className }: { p: FinishedProduct; className: string }) {
  return p.imageUrl
    ? <img src={p.imageUrl} alt={p.name} loading="lazy" className={`${className} object-cover`} />
    : <div className={`${className} grid place-items-center bg-peach/60 text-choc-500`} aria-hidden><CakeSlice size={className.includes('h-10') ? 20 : 40} /></div>
}

const bestBefore = (p: FinishedProduct) => <Badge tone={daysUntil(p.bestBefore) <= 14 ? 'warn' : 'ok'}>BB {day(p.bestBefore)}</Badge>

export default function Finished() {
  const { data, isLoading, isError } = useFinished()
  const { can } = useAuth()
  const [view, setView] = useView('grid')
  const nav = useNavigate()
  if (isError) return <EmptyState title="Could not load finished goods" hint="Reload the page to try again." />
  if (isLoading || !data) return <Loading />
  const showPrice = can('price:view')
  return (
    <>
      <PageHeader eyebrow="Canned desserts" title="Finished goods">
        <ViewToggle value={view} onChange={setView} />
      </PageHeader>
      {data.length === 0 ? <EmptyState title="No finished goods yet" /> : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {data.map((p) => (
            <Link key={p.id} to={`/finished/${p.id}`} className="block h-full rounded-2xl transition hover:shadow-md motion-reduce:transition-none">
              <Card className="flex h-full flex-col overflow-hidden">
                <Photo p={p} className="aspect-[4/3] w-full" />
                <div className="flex flex-1 flex-col p-5">
                  <div className="eyebrow">{p.sku}</div>
                  <h2 className="mt-1 line-clamp-2 font-display text-xl font-bold leading-tight">{p.name}</h2>
                  <p className="mt-1 line-clamp-2 text-sm text-choc-500">{p.tagline}</p>
                  <div className="mt-auto pt-5">
                    <div className="flex items-end justify-between gap-3 border-t border-sand pt-4">
                      <div><div className="eyebrow">In stock</div><div className="font-display text-2xl leading-none tabular-nums">{num(p.unitsInStock)}<span className="ml-1 font-sans text-xs text-choc-500">cups</span></div></div>
                      {showPrice && <div className="text-right"><div className="eyebrow">Wholesale</div><div className="text-sm font-semibold tabular-nums">{inr(p.wholesalePrice)}</div></div>}
                    </div>
                    <div className="mt-3">{bestBefore(p)}</div>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <Table head={['Product', 'In stock', 'Best before', ...(showPrice ? ['Wholesale'] : [])]}>
            {data.map((p) => (
              <tr key={p.id} onClick={() => nav(`/finished/${p.id}`)} className="cursor-pointer hover:bg-peach/30">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Photo p={p} className="h-10 w-10 shrink-0 rounded-lg" />
                    <div className="min-w-0"><Link to={`/finished/${p.id}`} className="font-medium hover:underline">{p.name}</Link><div className="text-xs text-choc-500">{p.sku} · {p.tagline}</div></div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums">{num(p.unitsInStock)} cups</td>
                <td className="px-4 py-3">{bestBefore(p)}</td>
                {showPrice && <td className="whitespace-nowrap px-4 py-3 tabular-nums">{inr(p.wholesalePrice)}</td>}
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </>
  )
}

export function FinishedDetail() {
  const { id } = useParams()
  const products = useFinished()
  const recipes = useRecipes()
  const ings = useIngredients()
  const batches = useBatches()
  const runs = useProductionRuns()
  const orders = useOrders()
  const customers = useCustomers()
  const { can } = useAuth()
  const queries = [products, recipes, ings, batches, runs, orders, customers]
  if (queries.some((q) => q.isError)) return <EmptyState title="Could not load this product" hint="Reload the page to try again." />
  if (!products.data || !recipes.data || !ings.data || !batches.data || !runs.data || !orders.data || !customers.data) return <Loading />
  const p = products.data.find((x) => x.id === id)
  if (!p) return <SubPage title="Product not found" backTo="/finished" backLabel="Finished goods"><EmptyState title="This product does not exist" /></SubPage>

  const showCost = can('cost:view')
  const showPrice = can('price:view')
  const recipe = recipes.data.find((r) => r.productId === p.id)
  const usable = withUsableStock(ings.data, batches.data)
  const possible = recipe ? batchesPossible(recipe.lines, usable) : undefined
  const limiting = ings.data.find((i) => i.id === possible?.limitingId)
  const unit = recipe ? costPerUnit(recipe, ings.data) : undefined
  const demand = productDemand(orders.data, p.id)
  const free = p.unitsInStock - demand.confirmed
  const left = daysUntil(p.bestBefore)
  const productRuns = runs.data.filter((r) => r.productId === p.id).sort((a, b) => (b.completedAt ?? b.plannedFor).localeCompare(a.completedAt ?? a.plannedFor)).slice(0, 5)
  const productOrders = orders.data.flatMap((o) => o.items.filter((i) => i.productId === p.id).map((i) => ({ o, i }))).sort((a, b) => b.o.createdAt.localeCompare(a.o.createdAt)).slice(0, 6)

  return (
    <SubPage bare title={p.name} subtitle={`${p.sku} · ${p.tagline}`} backTo="/finished" backLabel="Finished goods" deletePath={can('inventory:write') ? `/finished/${p.id}/delete` : undefined}
      actions={<>
        {can('production:write') && recipe && <Link to="/production/new"><Button variant="ghost">Plan a run</Button></Link>}
        {can('recipe:read') && recipe && <Link to={`/recipes/${recipe.id}`}><Button>View recipe</Button></Link>}
      </>}>
      <KpiRow>
        <Kpi label="In stock" value={num(p.unitsInStock)} sub={free < 0 ? `${num(-free)} short of confirmed orders` : `${num(free)} free after confirmed orders`} tone={p.unitsInStock === 0 || free < 0 ? 'velvet' : 'choc'} />
        <Kpi label="Committed" value={num(demand.confirmed)} sub={demand.draft > 0 ? `${num(demand.draft)} more in draft orders` : 'Confirmed orders'} tone={demand.confirmed > 0 ? 'amber' : 'choc'} />
        <Kpi label="Best before" value={day(p.bestBefore)} sub={left < 0 ? `Expired ${-left} days ago` : `${left} days left`} tone={left < 0 ? 'velvet' : left <= 14 ? 'amber' : 'fern'} />
        {showPrice && <Kpi label="Wholesale price" value={inr(p.wholesalePrice)} sub={showCost && unit !== undefined ? `${num(marginPct(p.wholesalePrice, unit))}% margin on ${inr(unit)} cost` : 'per cup'} />}
      </KpiRow>
      <div className="grid gap-4 xl:grid-cols-[1fr_2fr]">
        <div className="flex flex-col gap-4">
          <Card className="overflow-hidden"><Photo p={p} className="aspect-square w-full" /></Card>
          {can('recipe:read') && (
            <Card title="Recipe">
              {!recipe ? <p className="text-sm text-choc-500">No recipe yet.</p> : (
                <>
                  <InfoRow label="Batch yield" value={`${num(recipe.yieldUnits)} cups`} />
                  <InfoRow label="Ingredients" value={recipe.lines.length} />
                  <InfoRow label="Stock covers" value={<Badge tone={possible!.batches === 0 ? 'bad' : possible!.batches < 2 ? 'warn' : 'ok'}>{possible!.batches} batch{possible!.batches === 1 ? '' : 'es'}</Badge>} />
                  {limiting && <InfoRow label="Limited by" value={limiting.name} />}
                </>
              )}
            </Card>
          )}
        </div>
        <div className="flex flex-col gap-4">
          {showCost && recipe && (
            <Card title="Cost per cup">
              <Table compact head={['Ingredient', 'Per batch', 'Cost per cup']}>
                {recipe.lines.map((l) => {
                  const i = ings.data.find((x) => x.id === l.ingredientId)
                  return (
                    <tr key={l.ingredientId}>
                      <td className="px-3 py-2.5 font-medium">{i?.name ?? 'Unknown'}</td>
                      <td className="px-3 py-2.5 tabular-nums">{num(l.qty)} {i?.unit}</td>
                      <td className="px-3 py-2.5 tabular-nums">{inr(lineCost(l, ings.data) / recipe.yieldUnits)}</td>
                    </tr>
                  )
                })}
              </Table>
            </Card>
          )}
          {can('production:read') && (
            <Card title="Production" actions={<Link to="/production" className="text-xs underline">All runs</Link>}>
              {productRuns.length === 0 ? <p className="text-sm text-choc-500">No production runs yet.</p> : (
                <Table compact head={['Run', 'Cups', 'Date', 'Status']}>
                  {productRuns.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2.5 font-medium"><Link to={`/production/${r.id}`} className="hover:underline">{r.number}</Link></td>
                      <td className="px-3 py-2.5 tabular-nums">{num(r.units)}</td>
                      <td className="px-3 py-2.5">{day(r.completedAt ?? r.plannedFor)}</td>
                      <td className="px-3 py-2.5"><Badge tone={RUN_STATUS[r.status].tone}>{RUN_STATUS[r.status].label}</Badge></td>
                    </tr>
                  ))}
                </Table>
              )}
            </Card>
          )}
          {can('order:read') && (
            <Card title="Orders" actions={<Link to="/orders" className="text-xs underline">All orders</Link>}>
              {productOrders.length === 0 ? <p className="text-sm text-choc-500">No orders for this product yet.</p> : (
                <Table compact head={['Order', 'Customer', 'Cups', ...(showPrice ? ['Price'] : []), 'Status']}>
                  {productOrders.map(({ o, i }) => (
                    <tr key={o.id}>
                      <td className="px-3 py-2.5 font-medium"><Link to={`/orders/${o.id}`} className="hover:underline">{o.number}</Link></td>
                      <td className="px-3 py-2.5">{customers.data.find((c) => c.id === o.customerId)?.name}</td>
                      <td className="px-3 py-2.5 tabular-nums">{num(i.qty)}</td>
                      {showPrice && <td className="px-3 py-2.5 tabular-nums">{inr(i.unitPrice)}</td>}
                      <td className="px-3 py-2.5"><Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge></td>
                    </tr>
                  ))}
                </Table>
              )}
            </Card>
          )}
        </div>
      </div>
    </SubPage>
  )
}
