import { useNavigate } from 'react-router-dom'
import { ROLE_LABELS } from '../lib/permissions'
import { Card } from '../components/ui'
import { Logo } from './Layout'
import { useAuth } from './AuthContext'

export default function Login() {
  const { allUsers, login } = useAuth()
  const nav = useNavigate()
  return (
    <div className="grid min-h-screen place-items-center bg-peach/40 p-4">
      <Card className="w-full max-w-md p-8">
        <div className="mb-6 text-center"><Logo big /></div>
        <p className="eyebrow mb-3 text-center">Demo sign-in · choose a role</p>
        <div className="space-y-2">
          {allUsers.map((u) => (
            <button key={u.id} onClick={() => { login(u.id); nav('/') }}
              className="flex w-full items-center justify-between rounded-xl border border-sand bg-white px-4 py-3 text-left hover:bg-peach/40">
              <span className="font-medium">{u.name}</span>
              <span className="text-xs text-choc-500">{ROLE_LABELS[u.role]}</span>
            </button>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-choc-500">Good people. Good bakes. Great things ahead.</p>
      </Card>
    </div>
  )
}
