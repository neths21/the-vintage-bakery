import clsx from 'clsx'
import { ArrowLeft, ChevronRight, LayoutGrid, List, Trash2, Upload } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useState, Fragment, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

export function Card({ className, title, actions, children }: { className?: string; title?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className={clsx('rounded-2xl border border-sand bg-cream-100 shadow-[0_1px_0_rgba(74,42,21,.04)]', className)}>
      {title ? (
        <>
          <div className="flex items-center justify-between gap-2 border-b border-sand px-4 py-3">
            <h3 className="font-display text-lg leading-tight text-choc">{title}</h3>
            {actions && <div className="flex gap-2 text-sm">{actions}</div>}
          </div>
          <div className="p-4">{children}</div>
        </>
      ) : children}
    </div>
  )
}

/** Small label, large coloured number, optional caption. Used in a row of four on detail pages. */
export function Kpi({ label, value, sub, tone = 'choc' }: { label: string; value: string; sub?: string; tone?: 'choc' | 'fern' | 'velvet' | 'amber' }) {
  const color = { choc: 'text-choc', fern: 'text-fern', velvet: 'text-velvet', amber: 'text-amber' }[tone]
  return (
    <div className="min-w-0 rounded-2xl border border-sand bg-cream-100 p-5">
      <div className="eyebrow mb-2 truncate">{label}</div>
      <div className={clsx('font-display leading-tight tabular-nums break-words', color, value.length > 12 ? 'text-2xl' : 'text-3xl')}>{value}</div>
      {sub && <div className="mt-1 text-xs text-choc-500">{sub}</div>}
    </div>
  )
}
export const KpiRow = ({ children }: { children: ReactNode }) => <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-sand/70 py-2.5 last:border-b-0">
      <span className="w-40 shrink-0 text-xs font-medium text-choc-500">{label}</span>
      <span className="text-right text-sm font-semibold text-choc">{value}</span>
    </div>
  )
}

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm">
      {items.map((it, i) => (
        <Fragment key={i}>
          {i > 0 && <ChevronRight size={14} className="shrink-0 text-choc-500/70" />}
          {it.to && i < items.length - 1
            ? <Link to={it.to} className="text-choc-500 hover:underline">{it.label}</Link>
            : <span className={i === items.length - 1 ? 'font-semibold text-choc' : 'text-choc-500'}>{it.label}</span>}
        </Fragment>
      ))}
    </nav>
  )
}

export function PageHeader({ eyebrow, title, subtitle, children }: { eyebrow?: string; title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        <h1 className="font-display text-3xl font-bold text-choc">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-choc-500">{subtitle}</p>}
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
  return <span className={clsx('inline-block whitespace-nowrap rounded-full first-letter:uppercase px-2.5 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="eyebrow mb-2 block">{label}</span>
      {children}
      {error && <span className="mt-2 block text-xs text-velvet">{error}</span>}
    </label>
  )
}
const inputCls = 'w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm text-choc placeholder:text-choc-500/60'
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={clsx(inputCls, p.className)} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={clsx(inputCls, p.className)} />

export function SubPage({ title, subtitle, eyebrow, backTo, backLabel, actions, deletePath, bare, aside, children }: {
  title: string; subtitle?: string; eyebrow?: string; backTo: string; backLabel: string; actions?: ReactNode
  /** Route of the delete confirm subpage. Pass it only when the user may delete. */
  deletePath?: string; bare?: boolean; aside?: ReactNode; children: ReactNode
}) {
  // Same Back button, top right of the header, on every subpage. Delete sits before it.
  const back = (
    <>
      {deletePath && (
        <Link to={deletePath} className="inline-flex items-center gap-1.5 rounded-full border border-velvet/40 bg-cream-100 px-3.5 py-2 text-sm font-medium text-velvet hover:bg-velvet/10">
          <Trash2 size={15} /> Delete
        </Link>
      )}
      <Link to={backTo} className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream-100 px-3.5 py-2 text-sm font-medium text-choc hover:bg-peach/50">
        <ArrowLeft size={15} /> Back to {backLabel.replace(/^Back to /, '')}
      </Link>
    </>
  )
  if (bare) {
    return (
      <div>
        <PageHeader title={title} subtitle={subtitle}>{actions}{back}</PageHeader>
        {children}
      </div>
    )
  }
  return (
    <div>
      <PageHeader eyebrow={eyebrow} title={title}>{back}</PageHeader>
      <div className={clsx('grid items-start gap-6', aside && 'xl:grid-cols-[minmax(0,1fr)_22rem]')}>
        <Card className="p-6 sm:p-8">{children}</Card>
        {aside}
      </div>
    </div>
  )
}

export function Table({ head, children, compact }: { head: ReactNode[]; children: ReactNode; compact?: boolean }) {
  return (
    <div className={clsx('overflow-x-auto', compact && '[&_td]:px-3 [&_th]:px-3 [&_td:first-child]:pl-5 [&_th:first-child]:pl-5 [&_td:last-child]:pr-5 [&_th:last-child]:pr-5')}>
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-sand">{head.map((h, i) => <th key={i} className="eyebrow whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr></thead>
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

export type View = 'list' | 'grid'

/** The list or image view, kept in the URL as ?view=. Other query params are preserved. */
export function useView(fallback: View): [View, (v: View) => void] {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'grid' ? 'grid' : params.get('view') === 'list' ? 'list' : fallback
  const setView = (v: View) => { const p = new URLSearchParams(params); p.set('view', v); setParams(p, { replace: true }) }
  return [view, setView]
}

export function ViewToggle({ value, onChange }: { value: View; onChange: (v: View) => void }) {
  return (
    <div className="inline-flex overflow-hidden rounded-full border border-sand" role="group" aria-label="View">
      {([['list', List, 'List view'], ['grid', LayoutGrid, 'Image view']] as const).map(([v, Icon, label]) => (
        <button key={v} onClick={() => onChange(v)} aria-pressed={value === v} aria-label={label} title={label}
          className={clsx('px-3 py-2 transition motion-reduce:transition-none', value === v ? 'bg-choc text-cream' : 'bg-white text-choc-500 hover:bg-peach/40')}><Icon size={16} /></button>
      ))}
    </div>
  )
}

/** Picture picker: shows a preview, uploads a downscaled image, and lets the user remove it. */
export function ImageUpload({ preview, hasImage, hint, onPick, onRemove }: {
  preview: ReactNode; hasImage: boolean; hint: string; onPick: (file: File) => Promise<void>; onRemove: () => void
}) {
  const [err, setErr] = useState('')
  return (
    <div>
      <span className="eyebrow mb-2 block">Image (optional)</span>
      <div className="flex items-center gap-4">
        {preview}
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-sand bg-transparent px-4 py-2 text-sm font-medium text-choc transition hover:bg-peach/50 focus-within:ring-2 focus-within:ring-choc">
              <Upload size={16} /> {hasImage ? 'Replace image' : 'Upload image'}
              <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                setErr('')
                try { await onPick(file) } catch (er) { setErr(er instanceof Error ? er.message : 'Upload failed.') }
              }} />
            </label>
            {hasImage && <Button variant="ghost" onClick={onRemove}>Remove</Button>}
          </div>
          <p className="text-xs text-choc-500">{hint}</p>
          {err && <p role="alert" className="text-xs text-velvet">{err}</p>}
        </div>
      </div>
    </div>
  )
}
