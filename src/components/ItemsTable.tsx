import { Link, useNavigate } from 'react-router-dom'
import type { Item } from '../types'
import { useData } from '../data/store'
import { KIND_LABEL, fmtDate, isLate, shapeLabel, sizeLabel, unreadMessages } from '../lib/format'
import { ItemStatusBadge } from './ui'

export function ItemsTable({
  items,
  selected,
  onToggle,
  onToggleAll,
  onUpdate,
  hideOrder,
  extra,
  onRowClick,
}: {
  items: Item[]
  selected?: Set<string>
  onToggle?: (id: string) => void
  onToggleAll?: (ids: string[], on: boolean) => void
  onUpdate?: (item: Item) => void
  hideOrder?: boolean
  extra?: (item: Item) => React.ReactNode
  /** What a click on the row does. Default: open the item, or tick the box when rows can be selected. */
  onRowClick?: (item: Item) => void
}) {
  const { me, db, supplierName } = useData()
  const nav = useNavigate()
  const rowGo = (e: React.MouseEvent, it: Item) => {
    if ((e.target as HTMLElement).closest('a,button,input,label,select')) return
    if (onRowClick) onRowClick(it)
    else if (selected && onToggle) onToggle(it.id)
    else nav(`/items/${it.id}`)
  }
  const admin = me?.role === 'admin'
  const orderNo = (id: string) => db.orders.find((o) => o.id === id)?.number ?? '—'
  const shipmentRef = (id?: string | null) => db.shipments.find((s) => s.id === id)
  const allSelected = !!selected && items.length > 0 && items.every((i) => selected.has(i.id))

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {selected && (
              <th className="check">
                <input type="checkbox" checked={allSelected} onChange={(e) => onToggleAll?.(items.map((i) => i.id), e.target.checked)} aria-label="Select all" />
              </th>
            )}
            {!hideOrder && <th>Order</th>}
            <th>Item</th>
            <th>Size</th>
            <th className="num">Qty</th>
            {admin && <th>Supplier</th>}
            <th>Status</th>
            <th>Expected ready</th>
            <th>Shipment</th>
            {(onUpdate || extra) && <th></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((it) => {
            const sh = shipmentRef(it.shipmentId)
            const late = isLate(it)
            return (
              <tr key={it.id} className={`click ${selected?.has(it.id) ? 'selected' : ''}`} onClick={(e) => rowGo(e, it)}>
                {selected && (
                  <td className="check">
                    <input type="checkbox" checked={selected.has(it.id)} onChange={() => onToggle?.(it.id)} aria-label="Select" />
                  </td>
                )}
                {!hideOrder && (
                  <td className="nowrap">
                    <Link to={`/orders/${it.orderId}`}>{orderNo(it.orderId)}</Link>
                    <span className="muted"> #{it.lineNo}</span>
                  </td>
                )}
                <td>
                  <div className="item-cell">
                    <ItemThumb item={it} />
                    <div className="item-cell-text">
                      <Link to={`/items/${it.id}`} className="item-link">
                        {it.design || 'Unnamed item'}
                      </Link>
                      {it.kind !== 'rug' && <span className="tag">{KIND_LABEL[it.kind]}</span>}
                      {unreadMessages(it, me) > 0 && <span className="tag tag-msg">💬 New message</span>}
                      <ItemSpec item={it} />
                      {it.supplierNote && <div className="note">💬 {it.supplierNote}</div>}
                    </div>
                  </div>
                </td>
                <td className="nowrap">{sizeLabel(it)}</td>
                <td className="num">{it.quantity}</td>
                {admin && <td className="nowrap">{supplierName(it.supplierId)}</td>}
                <td>
                  <ItemStatusBadge item={it} />
                </td>
                <td className={`nowrap ${late ? 'late' : ''}`}>
                  {it.status === 'ready' || it.status === 'shipped' || it.status === 'delivered' ? (
                    <span className="muted">ready {fmtDate(it.readyDate)}</span>
                  ) : (
                    <>
                      {fmtDate(it.expectedReadyDate)}
                      {late && ' ⚠'}
                    </>
                  )}
                </td>
                <td className="nowrap">{sh ? <Link to={`/shipments/${sh.id}`}>{sh.reference}</Link> : <span className="muted">—</span>}</td>
                {(onUpdate || extra) && (
                  <td className="nowrap right">
                    {extra?.(it)}
                    {onUpdate && it.status !== 'cancelled' && !(me?.role === 'supplier' && (['shipped', 'delivered'].includes(it.status) || it.approval === 'pending')) && (
                      <button className="btn small" onClick={() => onUpdate(it)}>
                        Update
                      </button>
                    )}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Small photo of an item (latest photo; the design photo of the purchase order when there is nothing else). */
export function ItemThumb({ item, size = 'm' }: { item: Item; size?: 's' | 'm' }) {
  const photos = (item.photos ?? []).filter((p) => p.kind !== 'cad')
  const photo = photos[photos.length - 1]
  return <span className={`thumb thumb-${size}`}>{photo ? <img src={photo.url} alt="" loading="lazy" /> : <span className="thumb-none">No photo</span>}</span>
}

/** Colour, way of making and material of an item: the things that tell two rugs of the same design apart. */
export function ItemSpec({ item, withSize }: { item: Item; withSize?: boolean }) {
  const make = [item.quality, item.composition].filter(Boolean).join(' · ')
  return (
    <div className="item-spec">
      {withSize && (
        <div>
          <span className="spec-k">Size</span> {sizeLabel(item)}
        </div>
      )}
      {shapeLabel(item) && item.shape !== 'rectangle' && (
        <div>
          <span className="spec-k">Shape</span> {shapeLabel(item)}
        </div>
      )}
      {item.color && (
        <div>
          <span className="spec-k">Colour</span> {item.color}
        </div>
      )}
      {make && (
        <div>
          <span className="spec-k">Make</span> {make}
        </div>
      )}
      {item.customerReference && (
        <div>
          <span className="spec-k">Ref.</span> {item.customerReference}
        </div>
      )}
    </div>
  )
}
