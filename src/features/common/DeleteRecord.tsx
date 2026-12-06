import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Button, Card, EmptyState, Loading, SubPage } from '../../components/ui'
import { api } from '../../services'
import type { DeletableKind } from '../../services/deletion'
import { useDeleteInfo, useWrite } from '../hooks'

/** Where each kind lives. Kinds without a detail page are edited in place, so Back returns to that form. */
const KINDS: Record<DeletableKind, { noun: string; list: string; listLabel: string }> = {
  ingredient: { noun: 'item', list: '/inventory', listLabel: 'Ingredients' },
  finished: { noun: 'product', list: '/finished', listLabel: 'Finished goods' },
  purchaseOrder: { noun: 'purchase order', list: '/purchase-orders', listLabel: 'Purchase orders' },
  recipe: { noun: 'recipe', list: '/recipes', listLabel: 'Recipes' },
  productionRun: { noun: 'production run', list: '/production', listLabel: 'Production runs' },
  equipment: { noun: 'machine', list: '/equipment', listLabel: 'Equipment' },
  order: { noun: 'order', list: '/orders', listLabel: 'Orders' },
  customer: { noun: 'customer', list: '/customers', listLabel: 'Customers' },
  supplier: { noun: 'supplier', list: '/suppliers', listLabel: 'Suppliers' },
  category: { noun: 'category', list: '/categories', listLabel: 'Categories' },
  staff: { noun: 'staff member', list: '/staff', listLabel: 'Team' },
}

export function DeleteRecord({ kind }: { kind: DeletableKind }) {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const k = KINDS[kind]
  const info = useDeleteInfo(kind, id)
  const del = useWrite(() => api.deleteRecord(kind, id), () => nav(k.list))
  const record = `${k.list}/${id}`

  if (info.isError) return <SubPage title="Delete" backTo={k.list} backLabel={k.listLabel}><EmptyState title="Could not load this record" hint="Reload the page to try again." /></SubPage>
  if (info.isLoading) return <Loading />
  if (!info.data) return <SubPage title="Not found" backTo={k.list} backLabel={k.listLabel}><EmptyState title={`This ${k.noun} does not exist`} /></SubPage>

  const { name, note } = info.data
  const blocker = kind === 'staff' && id === user?.id ? 'You cannot delete the account you are signed in with.' : info.data.blocker

  return (
    <SubPage title={`Delete ${name}?`} eyebrow={`Delete ${k.noun}`} backTo={record} backLabel={name}>
      <div className="max-w-2xl space-y-5">
        {blocker ? (
          <div role="alert" className="rounded-xl border border-amber/40 bg-amber/10 p-4 text-sm">
            <p className="font-medium text-choc">This {k.noun} cannot be deleted</p>
            <p className="mt-1 text-choc-500">{blocker}</p>
          </div>
        ) : (
          <Card className="p-4">
            <p className="text-sm text-choc">This permanently removes <strong>{name}</strong>. It cannot be undone.</p>
            {note && <p className="mt-2 text-sm text-choc-500">{note}</p>}
          </Card>
        )}
        {del.isError && <p role="alert" className="text-sm text-velvet">{del.error.message}</p>}
        <div className="flex gap-3">
          {!blocker && <Button variant="danger" disabled={del.isPending} onClick={() => del.mutate(undefined)}>{del.isPending ? 'Deleting…' : `Delete ${k.noun}`}</Button>}
          <Button variant="ghost" onClick={() => nav(record)}>{blocker ? 'Back' : 'Cancel'}</Button>
        </div>
      </div>
    </SubPage>
  )
}
