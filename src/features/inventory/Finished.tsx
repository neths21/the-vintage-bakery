import { CakeSlice } from 'lucide-react'
import { Card, Loading, PageHeader } from '../../components/ui'
import { Badge } from '../../components/ui'
import { useAuth } from '../../app/AuthContext'
import { day, daysUntil, inr, num } from '../../lib/format'
import { useFinished } from '../hooks'

export default function Finished() {
  const { data, isLoading } = useFinished()
  const { can } = useAuth()
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Canned desserts" title="Finished goods" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.map((p) => (
          <Card key={p.id} className="overflow-hidden">
            {p.imageUrl
              ? <img src={p.imageUrl} alt={p.name} loading="lazy" className="aspect-square w-full object-cover" />
              : <div className="grid aspect-square w-full place-items-center bg-peach/60 text-choc-500" aria-hidden><CakeSlice size={48} /></div>}
            <div className="p-5">
            <div className="eyebrow mb-2">{p.sku}</div>
            <h2 className="font-display text-xl font-bold leading-tight">{p.name}</h2>
            <p className="mt-1 text-sm text-choc-500">{p.tagline}</p>
            <div className="mt-4 font-display text-3xl tabular-nums">{num(p.unitsInStock)}<span className="ml-1 text-sm font-normal text-choc-500">cups</span></div>
            <div className="mt-3 flex items-center justify-between text-sm">
              <Badge tone={daysUntil(p.bestBefore) <= 14 ? 'warn' : 'ok'}>BB {day(p.bestBefore)}</Badge>
              {can('finished:read') && <span className="text-choc-500">{inr(p.wholesalePrice)} wholesale</span>}
            </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
