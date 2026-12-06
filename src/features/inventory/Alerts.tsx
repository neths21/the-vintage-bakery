import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Card, EmptyState, Loading, PageHeader } from '../../components/ui'
import { useAuth } from '../../app/AuthContext'
import { api } from '../../services'
import { ServiceDueTable } from '../equipment/ServiceDue'
import { useAlerts, useEquipment, useWrite } from '../hooks'

export default function Alerts() {
  const { data, isLoading } = useAlerts()
  const mark = useWrite(api.markAlertRead)
  const nav = useNavigate()
  const { can } = useAuth()
  const machines = useEquipment()
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Attention" title="Alerts" />
      <Card>
        {data.length === 0 ? <EmptyState title="All clear" /> : (
          <ul className="divide-y divide-sand/70">
            {data.map((a) => (
              <li key={a.id} onClick={() => nav(`/inventory/${a.ingredientId}`)} className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-3 hover:bg-peach/30 ${a.read ? 'opacity-60' : ''}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex w-28 shrink-0 items-center"><Badge tone={a.kind === 'expiring' ? 'warn' : 'bad'}>{a.kind.replace(/_/g, ' ')}</Badge></span>
                  <Link to={`/inventory/${a.ingredientId}`} className="text-sm hover:underline">{a.message}</Link>
                </div>
                {!a.read && can('alert:ack') && <Button variant="ghost" onClick={(e) => { e.stopPropagation(); mark.mutate(a.id) }}>Mark read</Button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {can('equipment:read') && machines.data && (
        <Card title="Equipment service" className="mt-4"><ServiceDueTable machines={machines.data} /></Card>
      )}
    </>
  )
}
