import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { Badge, Button, Card, EmptyState, Field, Input, Loading, PageHeader, Select, SubPage, Table } from '../../components/ui'
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../../lib/permissions'
import { api } from '../../services'
import type { Role, User } from '../../types'
import { useUsers, useWrite } from '../hooks'

const ROLES = Object.keys(ROLE_LABELS) as Role[]

export default function Staff() {
  const { data, isLoading, isError } = useUsers()
  const { user } = useAuth()
  const nav = useNavigate()
  if (isError) return <p role="alert" className="p-10 text-center text-sm text-velvet">Could not load staff. Please retry.</p>
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader eyebrow="Staff" title="Team and access">
        <Link to="/staff/new"><Button><Plus size={16} /> Add staff</Button></Link>
      </PageHeader>
      <Card>
        {data.length === 0 ? <EmptyState title="No staff yet" /> : (
          <Table head={['Name', 'Role', 'Access', 'Status']}>
            {data.map((u) => (
              <tr key={u.id} onClick={() => nav(`/staff/${u.id}`)} className="cursor-pointer hover:bg-peach/30">
                <td className="px-4 py-3 font-medium"><Link to={`/staff/${u.id}`} className="hover:underline">{u.name}</Link>{u.id === user?.id && <span className="ml-2 text-xs text-choc-500">You</span>}</td>
                <td className="px-4 py-3">{ROLE_LABELS[u.role]}</td>
                <td className="px-4 py-3 tabular-nums">{ROLE_PERMISSIONS[u.role].length} permissions</td>
                <td className="px-4 py-3"><Badge tone={u.active ? 'ok' : 'neutral'}>{u.active ? 'Active' : 'Inactive'}</Badge></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Card title="What each role can do" className="mt-4">
        <ul className="grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-5">
          {ROLES.map((r) => (
            <li key={r}>
              <div className="font-medium">{ROLE_LABELS[r]}</div>
              <div className="mt-1 text-xs leading-relaxed text-choc-500">{ROLE_PERMISSIONS[r].map((p) => p.replace(':', ' ')).join(', ')}</div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

export function StaffForm() {
  const { id } = useParams()
  const { data } = useUsers()
  if (!data) return <Loading />
  const existing = id ? data.find((u) => u.id === id) : undefined
  if (id && !existing) return <SubPage title="Staff member not found" backTo="/staff" backLabel="Team"><EmptyState title="This person does not exist" /></SubPage>
  return <StaffFields key={id ?? 'new'} initial={existing} />
}

function StaffFields({ initial }: { initial?: User }) {
  const nav = useNavigate()
  const { user } = useAuth()
  const [f, setF] = useState<{ name: string; role: Role; active: boolean }>({ name: initial?.name ?? '', role: initial?.role ?? 'viewer', active: initial?.active ?? true })
  const [nameErr, setNameErr] = useState('')
  const [serverErr, setServerErr] = useState('')
  const save = useWrite(api.saveUser, () => nav('/staff'))
  const self = !!initial && initial.id === user?.id

  const submit = () => {
    setServerErr('')
    if (!f.name.trim()) { setNameErr('Enter a name.'); return }
    setNameErr('')
    save.mutate({ ...(initial ? { id: initial.id } : {}), ...f }, { onError: (e) => setServerErr(e.message) })
  }
  return (
    <SubPage title={initial ? initial.name : 'Add staff'} eyebrow="Staff" backTo="/staff" backLabel="Team" deletePath={initial ? `/staff/${initial.id}/delete` : undefined}>
      <div className="space-y-6">
        <Field label="Name" error={nameErr}><Input value={f.name} aria-invalid={!!nameErr} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Priya (Kitchen)" /></Field>
        <Field label="Role">
          <Select value={f.role} disabled={self} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </Select>
          <span className="mt-2 block text-xs text-choc-500">{self ? 'You cannot change your own role.' : `${ROLE_PERMISSIONS[f.role].length} permissions: ${ROLE_PERMISSIONS[f.role].map((p) => p.replace(':', ' ')).join(', ')}.`}</span>
        </Field>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={f.active} disabled={self} onChange={(e) => setF({ ...f, active: e.target.checked })} className="h-4 w-4 accent-[var(--color-choc)]" />
          <span>Active. Inactive staff cannot sign in.{self && ' You cannot deactivate yourself.'}</span>
        </label>
        {serverErr && <p role="alert" className="text-sm text-velvet">{serverErr}</p>}
        <div className="flex gap-3 pt-2"><Button onClick={submit} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</Button><Button variant="ghost" onClick={() => nav('/staff')}>Cancel</Button></div>
      </div>
    </SubPage>
  )
}
