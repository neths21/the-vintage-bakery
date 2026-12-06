import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, InfoRow, Input, Kpi, KpiRow, Loading, PageHeader, Select, SubPage, Table } from '../../components/ui'
import { day, inr, num } from '../../lib/format'
import { api } from '../../services'
import { RUN_STATUS } from '../../lib/status'
import { scaleByBatches, shortages } from '../../services/recipes'
import { withUsableStock } from '../../services/stock'
import { useBatches, useFinished, useIngredients, useProductionRuns, useRecipes, useWrite } from '../hooks'


export default function Production() {
  const runs = useProductionRuns()
  const products = useFinished()
  const { can } = useAuth()
  const nav = useNavigate()
  if (runs.isError || products.isError) return <p role="alert" className="p-10 text-center text-sm text-velvet">Could not load production runs. Please retry.</p>
  if (!runs.data || !products.data) return <Loading />
  const rows = [...runs.data].sort((a, b) => b.plannedFor.localeCompare(a.plannedFor))
  return (
    <>
      <PageHeader eyebrow="Production" title="Production runs">
        {can('production:write') && <Link to="/production/new"><Button><Plus size={16} /> Plan a run</Button></Link>}
      </PageHeader>
      <Card>
        {rows.length === 0 ? <EmptyState title="No production runs yet" hint="Plan a run to see what it needs from the store." /> : (
          <Table head={['Run', 'Product', 'Batches', 'Cups', 'Date', 'Status']}>
            {rows.map((r) => (
              <tr key={r.id} onClick={() => nav(`/production/${r.id}`)} className="cursor-pointer hover:bg-peach/30">
                <td className="px-4 py-3 font-medium"><Link to={`/production/${r.id}`} className="hover:underline">{r.number}</Link></td>
                <td className="px-4 py-3">{products.data.find((p) => p.id === r.productId)?.name}</td>
                <td className="px-4 py-3 tabular-nums">{r.batches}</td>
                <td className="px-4 py-3 tabular-nums">{num(r.units)}</td>
                <td className="px-4 py-3">{day(r.completedAt ?? r.plannedFor)}</td>
                <td className="px-4 py-3"><Badge tone={RUN_STATUS[r.status].tone}>{RUN_STATUS[r.status].label}</Badge></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

export function RunDetail() {
  const { id } = useParams()
  const runs = useProductionRuns()
  const products = useFinished()
  const recipes = useRecipes()
  const ings = useIngredients()
  const batchesQ = useBatches()
  const { can, user } = useAuth()
  const [err, setErr] = useState('')
  const complete = useWrite((i: string) => api.completeProductionRun(i, user!.name))
  const cancel = useWrite(api.cancelProductionRun)
  if (!runs.data || !products.data || !recipes.data || !ings.data || !batchesQ.data) return <Loading />
  const usable = withUsableStock(ings.data, batchesQ.data)
  const run = runs.data.find((r) => r.id === id)
  if (!run) return <SubPage title="Run not found" backTo="/production" backLabel="Production runs"><EmptyState title="This run does not exist" /></SubPage>
  const product = products.data.find((p) => p.id === run.productId)
  const recipe = recipes.data.find((r) => r.productId === run.productId)
  const need = recipe ? scaleByBatches(recipe.lines, run.batches) : []
  const short = shortages(need, usable)
  const planned = run.status === 'planned'
  const showCost = can('cost:view')
  const fail = { onError: (e: Error) => setErr(e.message) }

  const actions = planned && can('production:write') ? (
    <>
      <Button variant="ghost" disabled={cancel.isPending} onClick={() => { setErr(''); cancel.mutate(run.id, fail) }}>Cancel run</Button>
      <Button disabled={complete.isPending || short.length > 0} onClick={() => { setErr(''); complete.mutate(run.id, fail) }}>{complete.isPending ? 'Completing…' : 'Complete run'}</Button>
    </>
  ) : undefined

  return (
    <SubPage bare title={run.number} subtitle={product?.name} backTo="/production" backLabel="Production runs" actions={actions} deletePath={can('production:write') ? `/production/${run.id}/delete` : undefined}>
      <KpiRow>
        <Kpi label="Batches" value={`${run.batches}`} />
        <Kpi label="Cups" value={num(run.units)} />
        <Kpi label="Status" value={RUN_STATUS[run.status].label} tone={run.status === 'completed' ? 'fern' : planned ? 'amber' : 'choc'} />
        {showCost && run.totalCost !== undefined && <Kpi label="Ingredient cost" value={inr(run.totalCost)} sub={`${inr(run.totalCost / run.units)} per cup`} />}
      </KpiRow>
      {err && <p role="alert" className="mb-4 text-sm text-velvet">{err}</p>}
      {planned && short.length > 0 && <p role="alert" className="mb-4 text-sm text-velvet">Short on {short.map((s) => s.name).join(', ')}. Receive stock before completing this run.</p>}
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card title="Ingredients needed" actions={<span className="text-xs text-choc-500">Taken earliest expiry first</span>}>
          {!recipe ? <EmptyState title="No recipe for this product" /> : (
            <Table compact head={['Ingredient', 'Needed', 'Usable stock']}>
              {need.map((l) => {
                const i = usable.find((x) => x.id === l.ingredientId)
                return (
                  <tr key={l.ingredientId}>
                    <td className="px-3 py-2.5">{i ? <Link to={`/inventory/${i.id}`} className="font-medium hover:underline">{i.name}</Link> : 'Unknown'}</td>
                    <td className="px-3 py-2.5 tabular-nums">{num(l.qty)} {i?.unit}</td>
                    <td className="px-3 py-2.5"><Badge tone={i && i.onHand >= l.qty ? 'ok' : 'bad'}>{num(i?.onHand ?? 0)} {i?.unit}</Badge></td>
                  </tr>
                )
              })}
            </Table>
          )}
        </Card>
        <Card title="Run details">
          <InfoRow label="Planned for" value={day(run.plannedFor)} />
          {run.completedAt && <InfoRow label="Completed" value={day(run.completedAt)} />}
          {run.completedBy && <InfoRow label="Completed by" value={run.completedBy} />}
          {recipe && <InfoRow label="Recipe" value={<Link to={`/recipes/${recipe.id}`} className="underline">View recipe</Link>} />}
        </Card>
      </div>
    </SubPage>
  )
}

export function RunForm() {
  const products = useFinished()
  const recipes = useRecipes()
  const ings = useIngredients()
  const batchesQ = useBatches()
  const nav = useNavigate()
  const [f, setF] = useState(() => ({ productId: '', batches: '1', plannedFor: format(new Date(), 'yyyy-MM-dd') }))
  const [errs, setErrs] = useState<{ productId?: string; batches?: string; plannedFor?: string }>({})
  const [serverErr, setServerErr] = useState('')
  const save = useWrite(api.createProductionRun, (r) => nav(`/production/${r.id}`))
  if (!products.data || !recipes.data || !ings.data || !batchesQ.data) return <Loading />
  const withRecipe = products.data.filter((p) => recipes.data.some((r) => r.productId === p.id))
  const recipe = recipes.data.find((r) => r.productId === f.productId)
  const batches = Number(f.batches)
  const short = recipe && batches >= 1 ? shortages(scaleByBatches(recipe.lines, batches), withUsableStock(ings.data, batchesQ.data)) : []

  const submit = () => {
    setServerErr('')
    const e: typeof errs = {}
    if (!f.productId) e.productId = 'Choose a product.'
    if (!Number.isInteger(batches) || batches < 1) e.batches = 'Enter a whole number of batches.'
    if (!f.plannedFor) e.plannedFor = 'Choose a date.'
    setErrs(e)
    if (Object.keys(e).length) return
    save.mutate({ productId: f.productId, batches, plannedFor: f.plannedFor }, { onError: (er) => setServerErr(er.message) })
  }
  return (
    <SubPage title="Plan a production run" eyebrow="Production" backTo="/production" backLabel="Production runs">
      <div className="space-y-6">
        <Field label="Product" error={errs.productId}>
          <Select value={f.productId} aria-invalid={!!errs.productId} onChange={(e) => setF({ ...f, productId: e.target.value })}>
            <option value="">Select a product</option>{withRecipe.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Batches" error={errs.batches}>
          <Input type="number" min="1" step="1" inputMode="numeric" value={f.batches} aria-invalid={!!errs.batches} onChange={(e) => setF({ ...f, batches: e.target.value })} />
          {recipe && batches >= 1 && <span className="mt-2 block text-xs text-choc-500">Makes {num(recipe.yieldUnits * batches)} cups.</span>}
        </Field>
        <Field label="Planned date" error={errs.plannedFor}>
          <Input type="date" value={f.plannedFor} aria-invalid={!!errs.plannedFor} onChange={(e) => setF({ ...f, plannedFor: e.target.value })} />
        </Field>
        {short.length > 0 && <p role="alert" className="text-sm text-amber">Stock is short today: {short.map((s) => `${s.name} (${num(s.short)} ${s.unit})`).join(', ')}. You can still plan the run.</p>}
        {serverErr && <p role="alert" className="text-sm text-velvet">{serverErr}</p>}
        <div className="flex gap-3 pt-2"><Button onClick={submit} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Plan run'}</Button><Button variant="ghost" onClick={() => nav('/production')}>Cancel</Button></div>
      </div>
    </SubPage>
  )
}
