import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Loading, PageHeader, Table } from '../../components/ui'
import { day, num } from '../../lib/format'
import { useIngredients, useMovements } from '../hooks'
import { MovementForm } from './Ingredients'

export default function Movements() {
  const { data, isLoading } = useMovements()
  const ings = useIngredients().data ?? []
  const { can } = useAuth()
  const [open, setOpen] = useState(false)
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Ledger" title="Stock movements">
        {can('movement:write') && <Button onClick={() => setOpen(true)}><Plus size={16} /> Log movement</Button>}
      </PageHeader>
      <Card>
        {data.length === 0 ? <EmptyState title="No movements yet" /> : (
          <Table head={['Date', 'Item', 'Type', 'Qty', 'Note', 'By']}>
            {data.map((m) => {
              const i = ings.find((x) => x.id === m.ingredientId)
              return (
                <tr key={m.id}>
                  <td className="px-4 py-3">{day(m.at)}</td>
                  <td className="px-4 py-3 font-medium">{i?.name}</td>
                  <td className="px-4 py-3"><Badge tone={m.type === 'purchase' ? 'ok' : m.type === 'wastage' ? 'bad' : 'neutral'}>{m.type}</Badge></td>
                  <td className="px-4 py-3 tabular-nums">{m.qty > 0 ? '+' : ''}{num(m.qty)} {i?.unit}</td>
                  <td className="px-4 py-3 text-choc-500">{m.note}</td>
                  <td className="px-4 py-3 text-choc-500">{m.by}</td>
                </tr>
              )
            })}
          </Table>
        )}
      </Card>
      {open && <MovementForm onClose={() => setOpen(false)} />}
    </>
  )
}
