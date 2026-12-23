import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Item, ItemStatus, ShipmentStatus } from '../types'
import { getLang, setLang } from '../i18n'
import { INVOICE_STATE_LABEL, SHIPMENT_STATUS_LABEL, STATUS_HINT, STATUS_LABEL, type InvoiceState } from '../lib/format'

/** English / Hindi switch. */
export function LangSwitch() {
  const lang = getLang()
  return (
    <div className="lang-switch" data-notranslate>
      <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => lang !== 'en' && setLang('en')}>
        English
      </button>
      <button type="button" className={lang === 'hi' ? 'active' : ''} onClick={() => lang !== 'hi' && setLang('hi')}>
        हिन्दी
      </button>
    </div>
  )
}

export function StatusBadge({ status }: { status: ItemStatus }) {
  return (
    <span className={`badge st-${status}`} title={STATUS_HINT[status]}>
      {STATUS_LABEL[status]}
    </span>
  )
}

/** Status badge that shows the approval state first for supplier-created items. */
export function ItemStatusBadge({ item }: { item: Item }) {
  if (item.approval === 'pending')
    return (
      <span className="badge st-new" title="Created by the supplier, Koreman still has to approve it">
        Awaiting Koreman approval
      </span>
    )
  if (item.approval === 'rejected') return <span className="badge st-cancelled" style={{ textDecoration: 'none' }}>Rejected</span>
  if (item.preOrder && item.cad) return <CadBadge state={item.cad} />
  return <StatusBadge status={item.status} />
}

const CAD_LABEL = { requested: 'CAD requested', pending: 'CAD awaiting approval', approved: 'CAD approved', rejected: 'New CAD needed', notNeeded: 'No CAD needed' } as const
const CAD_HINT = {
  requested: 'Koreman asks for a CAD (design drawing) before the order is placed',
  pending: 'The CAD is uploaded, Koreman still has to approve it',
  approved: 'Koreman approved the CAD',
  rejected: 'Koreman rejected the CAD, please upload a new one',
  notNeeded: 'Koreman does not need a CAD for this item',
} as const
export function CadBadge({ state }: { state: keyof typeof CAD_LABEL }) {
  const cls = state === 'approved' || state === 'notNeeded' ? 'st-ready' : state === 'rejected' ? 'st-cancelled' : 'st-new'
  return (
    <span className={`badge ${cls}`} style={{ textDecoration: 'none' }} title={CAD_HINT[state]}>
      {CAD_LABEL[state]}
    </span>
  )
}

export function ShipmentBadge({ status }: { status: ShipmentStatus }) {
  return <span className={`badge sh-${status}`}>{SHIPMENT_STATUS_LABEL[status]}</span>
}

export function InvoiceBadge({ state }: { state: InvoiceState }) {
  return <span className={`badge inv-${state}`}>{INVOICE_STATE_LABEL[state]}</span>
}

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}

export function Card({ title, actions, children, className = '' }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-head">
          {title && <h2>{title}</h2>}
          {actions && <div className="actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="card-head">
          <h2>{title}</h2>
          <button className="btn ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- toasts

type Toast = { id: number; text: string; kind: 'ok' | 'error' }
let toasts: Toast[] = []
const toastListeners = new Set<() => void>()
function emit() {
  toastListeners.forEach((l) => l())
}
export function toast(text: string, kind: Toast['kind'] = 'ok') {
  const id = Date.now() + Math.random()
  toasts = [...toasts, { id, text, kind }]
  emit()
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id)
    emit()
  }, kind === 'error' ? 6000 : 3000)
}

export function Toasts() {
  const list = useSyncExternalStore(
    (cb) => {
      toastListeners.add(cb)
      return () => toastListeners.delete(cb)
    },
    () => toasts,
  )
  return (
    <div className="toasts">
      {list.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          {t.text}
        </div>
      ))}
    </div>
  )
}

/** Run an async action, show a toast, report busy state. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  async function run<T>(fn: () => Promise<T> | T, okText?: string): Promise<T | undefined> {
    setBusy(true)
    try {
      const r = await fn()
      if (okText) toast(okText)
      // void actions report success as `true`, so callers can test `!== undefined`
      return (r === undefined ? true : r) as T
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), 'error')
      return undefined
    } finally {
      setBusy(false)
    }
  }
  return { busy, run }
}

export function Field({ label, children, hint, wide }: { label: string; children: ReactNode; hint?: string; wide?: boolean }) {
  return (
    <label className={`field ${wide ? 'wide' : ''}`}>
      <span>{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  )
}

export function Stat({ label, value, tone, to }: { label: string; value: ReactNode; tone?: string; to?: string }) {
  const inner = (
    <>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </>
  )
  return to ? (
    <a className={`stat ${tone ?? ''}`} href={'#' + to}>
      {inner}
    </a>
  ) : (
    <div className={`stat ${tone ?? ''}`}>{inner}</div>
  )
}
