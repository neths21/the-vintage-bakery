import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, InfoRow, Input, Kpi, KpiRow, Loading, PageHeader, Select, SubPage, Table } from '../../components/ui'
import { inr, num } from '../../lib/format'
import { api } from '../../services'
import { batchCost, batchesPossible, costPerUnit, lineCost, marginPct, scaleLines } from '../../services/recipes'
import { withUsableStock } from '../../services/stock'
import type { FinishedProduct, Ingredient, Recipe, RecipeLine } from '../../types'
import { useBatches, useFinished, useIngredients, useRecipes, useWrite } from '../hooks'

const marginTone = (m: number) => (m >= 40 ? 'ok' : m >= 20 ? 'warn' : 'bad')

export default function Recipes() {
  const recipes = useRecipes()
  const products = useFinished()
  const ings = useIngredients()
  const batches = useBatches()
  const { can } = useAuth()
  const nav = useNavigate()
  if (recipes.isError || products.isError || ings.isError) return <p role="alert" className="p-10 text-center text-sm text-velvet">Could not load recipes. Please retry.</p>
  if (!recipes.data || !products.data || !ings.data || !batches.data) return <Loading />
  const usable = withUsableStock(ings.data, batches.data)
  const showCost = can('cost:view')
  const missing = products.data.filter((p) => !recipes.data.some((r) => r.productId === p.id)).length

  return (
    <>
      <PageHeader eyebrow="Products & Recipes" title="Recipes" subtitle={missing > 0 ? `${missing} product${missing > 1 ? 's' : ''} still without a recipe` : undefined}>
        {can('recipe:write') && missing > 0 && <Link to="/recipes/new"><Button><Plus size={16} /> Add recipe</Button></Link>}
      </PageHeader>
      <Card>
        {recipes.data.length === 0 ? <EmptyState title="No recipes yet" hint="Add a recipe to see its cost and what current stock can make." /> : (
          <Table head={['Product', 'Yield', 'Ingredients', 'Stock covers', ...(showCost ? ['Cost per cup', 'Margin'] : [])]}>
            {recipes.data.map((r) => {
              const p = products.data.find((x) => x.id === r.productId)
              const possible = batchesPossible(r.lines, usable)
              const unit = costPerUnit(r, ings.data)
              const margin = marginPct(p?.wholesalePrice ?? 0, unit)
              return (
                <tr key={r.id} onClick={() => nav(`/recipes/${r.id}`)} className="cursor-pointer hover:bg-peach/30">
                  <td className="px-4 py-3"><Link to={`/recipes/${r.id}`} className="font-medium hover:underline">{p?.name ?? 'Unknown product'}</Link><div className="text-xs text-choc-500">{p?.sku}</div></td>
                  <td className="px-4 py-3 tabular-nums">{num(r.yieldUnits)} cups</td>
                  <td className="px-4 py-3 tabular-nums">{r.lines.length}</td>
                  <td className="px-4 py-3"><Badge tone={possible.batches === 0 ? 'bad' : possible.batches < 2 ? 'warn' : 'ok'}>{possible.batches} batch{possible.batches === 1 ? '' : 'es'}</Badge></td>
                  {showCost && <td className="px-4 py-3 tabular-nums">{inr(unit)}</td>}
                  {showCost && <td className="px-4 py-3"><Badge tone={marginTone(margin)}>{num(margin)}%</Badge></td>}
                </tr>
              )
            })}
          </Table>
        )}
      </Card>
    </>
  )
}

export function RecipeDetail() {
  const { id } = useParams()
  const recipes = useRecipes()
  const products = useFinished()
  const ings = useIngredients()
  const batches = useBatches()
  const { can } = useAuth()
  const [target, setTarget] = useState('')
  if (!recipes.data || !products.data || !ings.data || !batches.data) return <Loading />
  const usable = withUsableStock(ings.data, batches.data)
  const r = recipes.data.find((x) => x.id === id)
  if (!r) return <SubPage title="Recipe not found" backTo="/recipes" backLabel="Recipes"><EmptyState title="This recipe does not exist" /></SubPage>
  const p = products.data.find((x) => x.id === r.productId)
  const showCost = can('cost:view')
  const unit = costPerUnit(r, ings.data)
  const price = p?.wholesalePrice ?? 0
  const possible = batchesPossible(r.lines, usable)
  const limiting = ings.data.find((i) => i.id === possible.limitingId)
  const units = Number(target)
  const lines: RecipeLine[] = units > 0 ? scaleLines(r, units) : r.lines
  const ingName = (lid: string) => usable.find((i) => i.id === lid)

  return (
    <SubPage bare title={p?.name ?? 'Recipe'} subtitle={p?.sku} backTo="/recipes" backLabel="Recipes" deletePath={can('recipe:write') ? `/recipes/${r.id}/delete` : undefined}
      actions={can('recipe:write') ? <Link to={`/recipes/${r.id}/edit`}><Button>Edit recipe</Button></Link> : undefined}>
      <KpiRow>
        <Kpi label="Batch yield" value={num(r.yieldUnits)} sub="cups per batch" />
        <Kpi label="Stock covers" value={`${possible.batches}`} sub={limiting ? `Limited by ${limiting.name}` : 'batches'} tone={possible.batches === 0 ? 'velvet' : possible.batches < 2 ? 'amber' : 'fern'} />
        {showCost && <Kpi label="Cost per cup" value={inr(unit)} sub={`${inr(batchCost(r.lines, ings.data))} per batch`} />}
        {showCost && <Kpi label="Margin" value={`${num(marginPct(price, unit))}%`} sub={`${inr(price)} wholesale`} tone={marginTone(marginPct(price, unit)) === 'ok' ? 'fern' : marginTone(marginPct(price, unit)) === 'warn' ? 'amber' : 'velvet'} />}
      </KpiRow>
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card title="Ingredients" actions={<label className="flex items-center gap-2 text-xs text-choc-500">Scale to
          <Input aria-label="Target cups" type="number" min="1" inputMode="numeric" placeholder={`${r.yieldUnits}`} value={target} onChange={(e) => setTarget(e.target.value)} className="w-24" /> cups</label>}>
          <Table compact head={['Ingredient', 'Needed', 'Usable stock', ...(showCost ? ['Line cost'] : [])]}>
            {lines.map((l) => {
              const i = ingName(l.ingredientId)
              return (
                <tr key={l.ingredientId}>
                  <td className="px-3 py-2.5">{i ? <Link to={`/inventory/${i.id}`} className="font-medium hover:underline">{i.name}</Link> : 'Unknown'}</td>
                  <td className="px-3 py-2.5 tabular-nums">{num(l.qty)} {i?.unit}</td>
                  <td className="px-3 py-2.5"><Badge tone={i && i.onHand >= l.qty ? 'ok' : 'bad'}>{num(i?.onHand ?? 0)} {i?.unit}</Badge></td>
                  {showCost && <td className="px-3 py-2.5 tabular-nums">{inr(lineCost(l, ings.data))}</td>}
                </tr>
              )
            })}
          </Table>
        </Card>
        <Card title="Method"><p className="text-sm leading-relaxed text-choc-700">{r.method || 'No method written yet.'}</p>
          <div className="mt-4"><InfoRow label="Ingredients" value={r.lines.length} /></div></Card>
      </div>
    </SubPage>
  )
}

export function RecipeForm() {
  const { id } = useParams()
  const recipes = useRecipes()
  const products = useFinished()
  const ings = useIngredients()
  if (!recipes.data || !products.data || !ings.data) return <Loading />
  const existing = id ? recipes.data.find((r) => r.id === id) : undefined
  if (id && !existing) return <SubPage title="Recipe not found" backTo="/recipes" backLabel="Recipes"><EmptyState title="This recipe does not exist" /></SubPage>
  const free = products.data.filter((p) => !recipes.data.some((r) => r.productId === p.id) || p.id === existing?.productId)
  return <RecipeFields key={id ?? 'new'} initial={existing} products={free} ingredients={ings.data} />
}

interface Draft { productId: string; yieldUnits: string; method: string; lines: { ingredientId: string; qty: string }[] }

function RecipeFields({ initial, products, ingredients }: { initial?: Recipe; products: FinishedProduct[]; ingredients: Ingredient[] }) {
  const nav = useNavigate()
  const back = initial ? `/recipes/${initial.id}` : '/recipes'
  const [f, setF] = useState<Draft>({
    productId: initial?.productId ?? '', yieldUnits: String(initial?.yieldUnits ?? 100), method: initial?.method ?? '',
    lines: initial?.lines.map((l) => ({ ingredientId: l.ingredientId, qty: String(l.qty) })) ?? [{ ingredientId: '', qty: '' }],
  })
  const [errs, setErrs] = useState<{ productId?: string; yieldUnits?: string; lines?: string }>({})
  const [serverErr, setServerErr] = useState('')
  const save = useWrite(api.saveRecipe, (r) => nav(`/recipes/${r.id}`))
  const setLine = (i: number, patch: Partial<Draft['lines'][number]>) => setF({ ...f, lines: f.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) })

  const submit = () => {
    setServerErr('')
    const e: typeof errs = {}
    if (!f.productId) e.productId = 'Choose a product.'
    if (!(Number(f.yieldUnits) > 0)) e.yieldUnits = 'Yield must be greater than zero.'
    const ids = f.lines.map((l) => l.ingredientId)
    if (f.lines.length === 0 || f.lines.some((l) => !l.ingredientId || !(Number(l.qty) > 0))) e.lines = 'Each line needs an ingredient and a quantity above zero.'
    else if (new Set(ids).size !== ids.length) e.lines = 'Each ingredient can appear only once.'
    setErrs(e)
    if (Object.keys(e).length) return
    save.mutate({ ...(initial ? { id: initial.id } : {}), productId: f.productId, yieldUnits: Number(f.yieldUnits), method: f.method.trim(), lines: f.lines.map((l) => ({ ingredientId: l.ingredientId, qty: Number(l.qty) })) },
      { onError: (er) => setServerErr(er.message) })
  }

  return (
    <SubPage title={initial ? 'Edit recipe' : 'Add recipe'} eyebrow="Products & Recipes" backTo={back} backLabel={initial ? 'Recipe' : 'Recipes'}>
      <div className="space-y-6">
        <Field label="Product" error={errs.productId}>
          <Select value={f.productId} disabled={!!initial} aria-invalid={!!errs.productId} onChange={(e) => setF({ ...f, productId: e.target.value })}>
            <option value="">Select a product</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Batch yield (cups)" error={errs.yieldUnits}>
          <Input type="number" min="1" inputMode="numeric" value={f.yieldUnits} aria-invalid={!!errs.yieldUnits} onChange={(e) => setF({ ...f, yieldUnits: e.target.value })} />
        </Field>
        <div>
          <span className="eyebrow mb-2 block">Ingredients per batch</span>
          <div className="space-y-3">
            {f.lines.map((l, i) => {
              const unit = ingredients.find((x) => x.id === l.ingredientId)?.unit
              return (
                <div key={i} className="flex items-center gap-3">
                  <Select aria-label={`Ingredient ${i + 1}`} value={l.ingredientId} onChange={(e) => setLine(i, { ingredientId: e.target.value })}>
                    <option value="">Select an ingredient</option>{ingredients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </Select>
                  <Input aria-label={`Quantity ${i + 1}`} type="number" step="any" inputMode="decimal" value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} className="w-32" />
                  <span className="w-9 shrink-0 text-sm text-choc-500">{unit}</span>
                  <button type="button" aria-label={`Remove line ${i + 1}`} onClick={() => setF({ ...f, lines: f.lines.filter((_, j) => j !== i) })} className="rounded-full p-2 text-choc-500 hover:bg-peach/60"><Trash2 size={16} /></button>
                </div>
              )
            })}
          </div>
          {errs.lines && <p role="alert" className="mt-2 text-xs text-velvet">{errs.lines}</p>}
          <Button variant="ghost" className="mt-3" onClick={() => setF({ ...f, lines: [...f.lines, { ingredientId: '', qty: '' }] })}><Plus size={16} /> Add ingredient</Button>
        </div>
        <Field label="Method (optional)"><Input value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })} placeholder="Short steps for the kitchen" /></Field>
        {serverErr && <p role="alert" className="text-sm text-velvet">{serverErr}</p>}
        <div className="flex gap-3 pt-2"><Button onClick={submit} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save recipe'}</Button><Button variant="ghost" onClick={() => nav(back)}>Cancel</Button></div>
      </div>
    </SubPage>
  )
}
