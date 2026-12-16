import { useNavigate } from 'react-router-dom'
import type { Item, Order } from '../types'
import { useData } from '../data/store'
import { KIND_LABEL, STATUS_LABEL, fmtDate, isLate, itemTitle, sizeLabel } from '../lib/format'
import { ItemStatusBadge } from './ui'

export function ItemGrid({ items, selected, onToggle }: { items: Item[]; selected?: Set<string>; onToggle?: (id: string) => void }) {
  return (
    <div className="card-grid">
      {items.map((i) => (
        <ItemCard key={i.id} item={i} selected={selected?.has(i.id)} onToggle={onToggle} />
      ))}
    </div>
  )
}

export function ItemCard({ item, selected, onToggle }: { item: Item; selected?: boolean; onToggle?: (id: string) => void }) {
  const { me, db, supplierName } = useData()
  const nav = useNavigate()
  const order = db.orders.find((o) => o.id === item.orderId)
  const photo = item.photos?.[item.photos.length - 1]
  const specLine = item.managed ? [item.quality, item.composition, item.color].filter(Boolean).join(' · ') : ''
  const late = isLate(item)
  const done = ['ready', 'shipped', 'delivered'].includes(item.status)
  const overlay = [KIND_LABEL[item.kind], me?.role === 'admin' ? supplierName(item.supplierId) : null].filter(Boolean).join(' · ')
  return (
    <div className={`tile ${selected ? 'selected' : ''}`} onClick={() => nav(`/items/${item.id}`)} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && nav(`/items/${item.id}`)}>
      <div className="tile-media">
        {photo ? <img src={photo.url} alt="" loading="lazy" /> : <span className="tile-noimg">No photo yet</span>}
        <span className="tile-overlay">{overlay}</span>
        {onToggle && (
          <input
            type="checkbox"
            className="tile-check"
            checked={!!selected}
            onClick={(e) => e.stopPropagation()}
            onChange={() => onToggle(item.id)}
            aria-label="Select"
          />
        )}
        {(item.photos?.length ?? 0) > 1 && <span className="tile-count">{item.photos!.length} photos</span>}
      </div>
      <div className="tile-body">
        <div className="tile-sub">
          {order?.number} #{item.lineNo}
        </div>
        <div className="tile-title" title={itemTitle(item)}>{itemTitle(item) || 'Unnamed item'}</div>
        <div className="tile-line">{[sizeLabel(item), item.quantity > 1 ? `${item.quantity} pcs` : null].filter(Boolean).join(' · ')}</div>
        <div className="tile-line muted" title={specLine || undefined}>{item.customerReference ? `Ref: ${item.customerReference}` : specLine || ' '}</div>
      </div>
      <div className="tile-foot">
        <span className={`tile-date ${late ? 'late' : ''}`} title={done ? 'Ready' : late ? 'Was due' : 'Expected ready'}>
          {done ? `✓ ${fmtDate(item.readyDate)}` : item.expectedReadyDate ? fmtDate(item.expectedReadyDate) : ''}
        </span>
        <ItemStatusBadge item={item} />
      </div>
    </div>
  )
}

export function OrderCard({ order }: { order: Order }) {
  const { me, db, supplierName } = useData()
  const nav = useNavigate()
  const items = db.items.filter((i) => i.orderId === order.id)
  const photo = items.flatMap((i) => i.photos ?? []).at(-1)
  const counts = new Map<string, number>()
  items.forEach((i) => counts.set(i.status, (counts.get(i.status) ?? 0) + 1))
  const late = items.some(isLate)
  const designs = [...new Set(items.map((i) => i.design).filter(Boolean))]
  const overlay = [order.kind === 'proposal' ? 'Design proposal' : null, me?.role === 'admin' ? supplierName(order.supplierId) : null, `${items.length} item${items.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ')
  const allDone = items.length > 0 && items.every((i) => ['delivered', 'cancelled'].includes(i.status))
  return (
    <div className="tile" onClick={() => nav(`/orders/${order.id}`)} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && nav(`/orders/${order.id}`)}>
      <div className="tile-media">
        {photo ? <img src={photo.url} alt="" loading="lazy" /> : <span className="tile-noimg">No photo yet</span>}
        <span className="tile-overlay">{overlay}</span>
      </div>
      <div className="tile-body">
        <div className="tile-sub">Ordered {fmtDate(order.orderDate)}</div>
        <div className="tile-title" title={order.number}>{order.number}</div>
        <div className="tile-line">{designs.slice(0, 3).join(', ') + (designs.length > 3 ? ` +${designs.length - 3}` : '') || '—'}</div>
        <div className="tile-line muted">{order.requiredBy ? `Required by ${fmtDate(order.requiredBy)}` : ' '}</div>
      </div>
      <div className="tile-foot">
        <span className="tile-date muted">
          {[...counts.entries()]
            .map(([s, n]) => `${n} ${STATUS_LABEL[s as Item['status']].toLowerCase()}`)
            .join(' · ') || 'No items'}
        </span>
        {order.draft ? <span className="badge st-new">Not placed yet</span> : items.some((i) => i.approval === 'pending') ? <span className="badge st-new">Awaiting approval</span> : allDone ? <span className="badge st-delivered">Completed</span> : late ? <span className="badge st-cancelled" style={{ textDecoration: 'none' }}>Late</span> : null}
      </div>
    </div>
  )
}
