import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useData } from '../data/store'
import { Card, Empty, PageHeader } from '../components/ui'
import { ItemsTable } from '../components/ItemsTable'
import { StatusDialog } from '../components/StatusDialog'
import { ItemGrid } from '../components/ItemCard'
import { ITEM_STATUSES, KIND_LABEL, OPEN_STATUSES, STATUS_LABEL, isLate } from '../lib/format'
import type { ItemKind, ItemStatus } from '../types'

export default function Items() {
  const { me, db } = useData()
  const [params, setParams] = useSearchParams()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [dialog, setDialog] = useState<string[] | null>(null)
  const admin = me?.role === 'admin'
  const [view, setView] = useState<'cards' | 'list'>(() => (localStorage.getItem('koreman-view') as 'cards' | 'list') || 'cards')
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const q = params.get('q') ?? ''
  const status = params.get('status') ?? 'open'
  const supplier = params.get('supplier') ?? ''
  const kind = params.get('kind') ?? ''
  const late = params.get('late') === '1'

  function set(key: string, value: string) {
    const p = new URLSearchParams(params)
    if (value) p.set(key, value)
    else p.delete(key)
    setParams(p, { replace: true })
  }

  const filtered = useMemo(() => {
    const needle = q.toLowerCase()
    return db.items
      .filter((i) => {
        if (status === 'open' && !OPEN_STATUSES.includes(i.status)) return false
        if (status === 'approval') {
          if (i.approval !== 'pending') return false
        } else if (status !== 'open' && status !== 'all' && i.status !== status) return false
        if (supplier && i.supplierId !== supplier) return false
        if (kind && i.kind !== kind) return false
        if (late && !isLate(i)) return false
        if (needle) {
          const order = db.orders.find((o) => o.id === i.orderId)
          const ship = db.shipments.find((s) => s.id === i.shipmentId)
          const hay = [i.design, i.quality, i.color, i.customerReference, i.supplierNote, i.koremanNote, order?.number, ship?.reference, `${i.widthCm}x${i.lengthCm}`]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
          if (!hay.includes(needle)) return false
        }
        return true
      })
      .sort((a, b) => {
        const oa = db.orders.find((o) => o.id === a.orderId)?.number ?? ''
        const ob = db.orders.find((o) => o.id === b.orderId)?.number ?? ''
        return ob.localeCompare(oa) || a.lineNo - b.lineNo
      })
  }, [db, q, status, supplier, kind, late])

  // if search was used and nothing open matched, the user probably means "all"
  const searchingClosed = q && status === 'open' && filtered.length === 0

  const sel = [...selected].filter((id) => filtered.some((i) => i.id === id))

  return (
    <>
      <PageHeader
        title={admin ? 'Rug tracker' : 'My items'}
        subtitle="Every rug and sample ordered by Koreman, with its current status"
        actions={
          <Link className="btn primary" to="/orders/new">
            {admin ? '+ New order' : '+ New order / design proposal'}
          </Link>
        }
      />
      <Card>
        <div className="filters">
          <input placeholder="Search…" value={q} onChange={(e) => set('q', e.target.value)} />
          <select value={status} onChange={(e) => set('status', e.target.value === 'open' ? '' : e.target.value)}>
            <option value="open">All open (not shipped)</option>
            <option value="all">Everything</option>
            <option value="approval">Awaiting Koreman approval</option>
            {ITEM_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s as ItemStatus]}
              </option>
            ))}
          </select>
          {admin && (
            <select value={supplier} onChange={(e) => set('supplier', e.target.value)}>
              <option value="">All suppliers</option>
              {db.suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <select value={kind} onChange={(e) => set('kind', e.target.value)}>
            <option value="">Rugs & samples</option>
            {(Object.keys(KIND_LABEL) as ItemKind[]).map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
          <label className="checkbox">
            <input type="checkbox" checked={late} onChange={(e) => set('late', e.target.checked ? '1' : '')} /> Only late
          </label>
          <span className="spacer" />
          <div className="segmented">
            {(['cards', 'list'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={view === v ? 'active' : ''}
                onClick={() => {
                  setView(v)
                  localStorage.setItem('koreman-view', v)
                }}
              >
                {v === 'cards' ? 'Cards' : 'List'}
              </button>
            ))}
          </div>
        </div>

        {sel.length > 0 && (
          <div className="bulkbar">
            <strong>{sel.length} selected</strong>
            <button className="btn primary small" onClick={() => setDialog(sel)}>
              Change status
            </button>
            <button className="btn ghost small" onClick={() => setSelected(new Set())}>
              Clear
            </button>
          </div>
        )}

        {filtered.length === 0 ? (
          <Empty>
            {searchingClosed ? (
              <>
                No open items match “{q}”.{' '}
                <button className="linklike" onClick={() => set('status', 'all')}>
                  Search shipped and delivered items too
                </button>
              </>
            ) : (
              'No items match these filters.'
            )}
          </Empty>
        ) : view === 'cards' ? (
          <ItemGrid items={filtered} selected={selected} onToggle={toggle} />
        ) : (
          <ItemsTable
            items={filtered}
            selected={selected}
            onToggle={toggle}
            onToggleAll={(ids, on) =>
              setSelected((s) => {
                const n = new Set(s)
                ids.forEach((id) => (on ? n.add(id) : n.delete(id)))
                return n
              })
            }
            onUpdate={(i) => setDialog([i.id])}
          />
        )}
        <p className="muted small pad">{filtered.length} item(s)</p>
      </Card>
      {dialog && (
        <StatusDialog
          ids={dialog}
          onClose={(changed) => {
            setDialog(null)
            if (changed) setSelected(new Set())
          }}
        />
      )}
    </>
  )
}
