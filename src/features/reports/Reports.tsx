import { useState } from 'react'
import { useAuth } from '../../app/AuthContext'
import { Card, EmptyState, Kpi, KpiRow, Loading, PageHeader, Select, Table } from '../../components/ui'
import { inr, num } from '../../lib/format'
import { costPerUnit } from '../../services/recipes'
import { productionSummary, salesSummary, sinceDate, wastageSummary } from '../../services/reports'
import { useCustomers, useFinished, useIngredients, useMovements, useOrders, useProductionRuns, useRecipes } from '../hooks'

const WINDOWS = [{ days: 30, label: 'Last 30 days' }, { days: 90, label: 'Last 90 days' }, { days: 0, label: 'All time' }]

export default function Reports() {
  const orders = useOrders()
  const customers = useCustomers()
  const products = useFinished()
  const runs = useProductionRuns()
  const moves = useMovements()
  const ings = useIngredients()
  const recipes = useRecipes()
  const { can } = useAuth()
  const [days, setDays] = useState(30)
  const failed = [orders, customers, products, runs, moves, ings, recipes].some((q) => q.isError)
  if (failed) return <p role="alert" className="p-10 text-center text-sm text-velvet">Could not load reports. Please retry.</p>
  if (!orders.data || !customers.data || !products.data || !runs.data || !moves.data || !ings.data || !recipes.data) return <Loading />

  const showCost = can('cost:view')
  const since = sinceDate(days)
  const sales = salesSummary(orders.data, since)
  const production = productionSummary(runs.data, since)
  const wastage = wastageSummary(moves.data, since)
  const pName = (id: string) => products.data.find((p) => p.id === id)?.name ?? 'Unknown'
  const wasteValue = wastage.reduce((s, w) => s + w.value, 0)

  return (
    <>
      <PageHeader eyebrow="Reports" title="Sales, production and wastage">
        <div className="w-44"><Select aria-label="Period" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {WINDOWS.map((w) => <option key={w.days} value={w.days}>{w.label}</option>)}
        </Select></div>
      </PageHeader>
      <KpiRow>
        <Kpi label="Revenue" value={inr(sales.revenue)} sub="Delivered orders" />
        <Kpi label="Orders delivered" value={num(sales.orders)} />
        <Kpi label="Cups sold" value={num(sales.units)} />
        {showCost && <Kpi label="Wastage value" value={inr(wasteValue)} tone={wasteValue > 0 ? 'amber' : 'choc'} />}
      </KpiRow>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Sales by customer">
          {sales.byCustomer.length === 0 ? <EmptyState title="No deliveries in this period" /> : (
            <Table compact head={['Customer', 'Orders', 'Cups', 'Revenue']}>
              {sales.byCustomer.map((r) => (
                <tr key={r.id}><td className="px-3 py-2.5 font-medium">{customers.data.find((c) => c.id === r.id)?.name ?? 'Unknown'}</td>
                  <td className="px-3 py-2.5 tabular-nums">{r.orders}</td><td className="px-3 py-2.5 tabular-nums">{num(r.units)}</td><td className="px-3 py-2.5 tabular-nums">{inr(r.revenue)}</td></tr>
              ))}
            </Table>
          )}
        </Card>
        <Card title="Sales by product">
          {sales.byProduct.length === 0 ? <EmptyState title="No deliveries in this period" /> : (
            <Table compact head={['Product', 'Cups', 'Revenue']}>
              {sales.byProduct.map((r) => (
                <tr key={r.id}><td className="px-3 py-2.5 font-medium">{pName(r.id)}</td>
                  <td className="px-3 py-2.5 tabular-nums">{num(r.units)}</td><td className="px-3 py-2.5 tabular-nums">{inr(r.revenue)}</td></tr>
              ))}
            </Table>
          )}
        </Card>
        <Card title="Production">
          {production.length === 0 ? <EmptyState title="No completed runs in this period" /> : (
            <Table compact head={['Product', 'Runs', 'Cups', ...(showCost ? ['Cost per cup', 'Margin'] : [])]}>
              {production.map((r) => {
                const price = products.data.find((p) => p.id === r.productId)?.wholesalePrice ?? 0
                const unit = r.units > 0 ? r.cost / r.units : 0
                const recipe = recipes.data.find((x) => x.productId === r.productId)
                return (
                  <tr key={r.productId}><td className="px-3 py-2.5 font-medium">{pName(r.productId)}</td>
                    <td className="px-3 py-2.5 tabular-nums">{r.runs}</td><td className="px-3 py-2.5 tabular-nums">{num(r.units)}</td>
                    {showCost && <td className="px-3 py-2.5 tabular-nums">{inr(unit)}{recipe && <span className="block text-xs text-choc-500">now {inr(costPerUnit(recipe, ings.data))}</span>}</td>}
                    {showCost && <td className="px-3 py-2.5 tabular-nums">{price > 0 ? `${num(((price - unit) / price) * 100)}%` : 'n/a'}</td>}
                  </tr>
                )
              })}
            </Table>
          )}
        </Card>
        <Card title="Wastage">
          {wastage.length === 0 ? <EmptyState title="No wastage recorded in this period" hint="That is good news." /> : (
            <Table compact head={['Ingredient', 'Quantity', ...(showCost ? ['Value'] : [])]}>
              {wastage.map((r) => {
                const i = ings.data.find((x) => x.id === r.ingredientId)
                return (
                  <tr key={r.ingredientId}><td className="px-3 py-2.5 font-medium">{i?.name ?? 'Unknown'}</td>
                    <td className="px-3 py-2.5 tabular-nums">{num(r.qty)} {i?.unit}</td>
                    {showCost && <td className="px-3 py-2.5 tabular-nums">{inr(r.value)}</td>}</tr>
                )
              })}
            </Table>
          )}
        </Card>
      </div>
    </>
  )
}
