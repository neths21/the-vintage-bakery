import { Link } from 'react-router-dom'
import { Badge, Button, Card, EmptyState, Loading, PageHeader } from '../../components/ui'
import { api } from '../../services'
import { useAlerts, useWrite } from '../hooks'

export default function Alerts() {
  const { data, isLoading } = useAlerts()
  const mark = useWrite(api.markAlertRead)
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Attention" title="Alerts" />
      <Card>
        {data.length === 0 ? <EmptyState title="All clear" /> : (
          <ul className="divide-y divide-sand/70">
            {data.map((a) => (
              <li key={a.id} className={`flex items-center justify-between gap-3 px-4 py-3 ${a.read ? 'opacity-60' : ''}`}>
                <div className="flex items-center gap-3">
                  <Badge tone={a.kind === 'expiring' ? 'warn' : 'bad'}>{a.kind.replace(/_/g, ' ')}</Badge>
                  <span className="text-sm">{a.message}</span>
                </div>
                <div className="flex gap-2">
                  <Link to="/inventory" className="text-sm underline">View</Link>
                  {!a.read && <Button variant="ghost" onClick={() => mark.mutate(a.id)}>Mark read</Button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}
