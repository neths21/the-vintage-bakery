import { Link, useNavigate } from 'react-router-dom'
import { Badge, EmptyState, Table } from '../../components/ui'
import { day } from '../../lib/format'
import { nextServiceDue, serviceDaysLeft, serviceDue } from '../../services/equipment'
import type { Equipment } from '../../types'

/** Machines due for service within a week or overdue. Shared by the dashboard and the alerts page. */
export function ServiceDueTable({ machines }: { machines: Equipment[] }) {
  const nav = useNavigate()
  const due = serviceDue(machines)
  if (due.length === 0) return <EmptyState title="All machines are serviced" hint="No machine is due or overdue for service." />
  return (
    <Table compact head={['Machine', 'Location', 'Next service', 'Status']}>
      {due.map((e) => {
        const left = serviceDaysLeft(e)
        return (
          <tr key={e.id} onClick={() => nav(`/equipment/${e.id}`)} className="cursor-pointer hover:bg-peach/30">
            <td className="min-w-36 px-4 py-3 font-medium"><Link to={`/equipment/${e.id}`} className="hover:underline">{e.name}</Link><div className="text-xs font-normal text-choc-500">{e.code}</div></td>
            <td className="whitespace-nowrap px-4 py-3">{e.location}</td>
            <td className="whitespace-nowrap px-4 py-3 tabular-nums">{day(nextServiceDue(e))}</td>
            <td className="px-4 py-3"><Badge tone={left < 0 ? 'bad' : 'warn'}>{left < 0 ? `Overdue ${-left}d` : left === 0 ? 'Due today' : `Due in ${left}d`}</Badge></td>
          </tr>
        )
      })}
    </Table>
  )
}
