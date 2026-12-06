import clsx from 'clsx'
import { X } from 'lucide-react'
import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx('rounded-2xl border border-sand bg-cream-100 shadow-[0_1px_0_rgba(74,42,21,.04)]', className)}>{children}</div>
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="eyebrow mb-1">— {eyebrow} —</div>}
        <h1 className="font-display text-3xl font-bold text-choc">{title}</h1>
      </div>
      <div className="flex gap-2">{children}</div>
    </div>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }
export function Button({ variant = 'primary', className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={clsx(
        'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' && 'bg-choc text-cream hover:bg-choc-700',
        variant === 'ghost' && 'border border-sand bg-transparent text-choc hover:bg-peach/50',
        variant === 'danger' && 'bg-velvet text-white hover:opacity-90',
        className,
      )}
    />
  )
}

const tones = {
  ok: 'bg-fern-100 text-fern', warn: 'bg-amber-100 text-amber', bad: 'bg-velvet-100 text-velvet', neutral: 'bg-peach/70 text-choc-700',
}
export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={clsx('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="eyebrow mb-1 block">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-velvet">{error}</span>}
    </label>
  )
}
const inputCls = 'w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm text-choc placeholder:text-choc-500/60'
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={clsx(inputCls, p.className)} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={clsx(inputCls, p.className)} />

export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl bg-cream-100 p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1 hover:bg-peach/60"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-sand">{head.map((h, i) => <th key={i} className="eyebrow px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-sand/70">{children}</tbody>
      </table>
    </div>
  )
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="px-6 py-14 text-center">
      <div className="font-display text-lg font-semibold">{title}</div>
      <div className="mt-1 text-sm text-choc-500">{hint ?? 'Good people. Good bakes. Great things ahead.'}</div>
    </div>
  )
}

export const Loading = () => <div className="p-10 text-center text-sm text-choc-500">Warming up the oven…</div>
