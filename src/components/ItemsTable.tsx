import { Link, useNavigate } from 'react-router-dom'
import type { Item } from '../types'
import { useData } from '../data/store'
import { KIND_LABEL, fmtDate, isLate, itemTitle, sizeLabel } from '../lib/format'
import { ItemStatusBadge } from './ui'

export function ItemsTable({
  items,
  selected,
  onToggle,
  onToggleAll,
  onUpdate,
  hideOrder,
  extra,
}: {
  items: Item[]
  selected?: Set<string>
  onToggle?: (id: string) => void
  onToggleAll?: (ids: string[], on: boolean) => void
  onUpdate?: (item: Item) => void
  hideOrder?: boolean
  extra?: (item: Item) => React.ReactNode
}) {
  const { me, db, supplierName } = useData()
  const nav = useNavigate()
  const rowGo = (e: React.MouseEvent, to: string) => {
    if ((e.target as HTMLElement).closest('a,button,input,label,select')) return
    nav(to)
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
            <th>Customer ref.</th>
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
              <tr key={it.id} className={`click ${selected?.has(it.id) ? 'selected' : ''}`} onClick={(e) => rowGo(e, `/items/${it.id}`)}>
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
                  <Link to={`/items/${it.id}`} className="item-link">
                    {itemTitle(it) || 'Unnamed item'}
                  </Link>
                  {it.kind !== 'rug' && <span className="tag">{KIND_LABEL[it.kind]}</span>}
                  {it.supplierNote && <div className="note">💬 {it.supplierNote}</div>}
                </td>
                <td className="nowrap">{sizeLabel(it)}</td>
                <td className="num">{it.quantity}</td>
                {admin && <td className="nowrap">{supplierName(it.supplierId)}</td>}
                <td>{it.customerReference ?? <span className="muted">—</span>}</td>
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
