import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../data/store'
import { Card, Empty, PageHeader } from '../components/ui'
import { ITEM_STATUSES, STATUS_LABEL, fmtDate } from '../lib/format'

export default function Orders() {
  const { me, db, supplierName } = useData()
  const [q, setQ] = useState('')
  const [showDone, setShowDone] = useState(false)
  const admin = me?.role === 'admin'

  const rows = db.orders
    .map((o) => {
      const items = db.items.filter((i) => i.orderId === o.id)
      const done = items.length > 0 && items.every((i) => ['delivered', 'cancelled'].includes(i.status))
      return { o, items, done }
    })
    .filter(({ o, items, done }) => {
      if (!showDone && done) return false
      if (!q) return true
      const hay = [o.number, o.notes, supplierName(o.supplierId), ...items.map((i) => `${i.design} ${i.customerReference ?? ''}`)].join(' ').toLowerCase()
      return hay.includes(q.toLowerCase())
    })
    .sort((a, b) => b.o.orderDate.localeCompare(a.o.orderDate) || b.o.number.localeCompare(a.o.number))

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle={admin ? 'Purchase orders placed with our suppliers' : 'Orders placed by Koreman'}
        actions={
          admin && (
            <Link className="btn primary" to="/orders/new">
              + New order
            </Link>
          )
        }
      />
      <Card>
        <div className="filters">
          <input placeholder="Search order, design, customer…" value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="checkbox">
            <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show completed orders
          </label>
        </div>
        {rows.length === 0 ? (
          <Empty>{admin ? 'No orders yet. Create the first one with “New order”.' : 'No open orders.'}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  {admin && <th>Supplier</th>}
                  <th>Order date</th>
                  <th>Required by</th>
                  <th className="num">Items</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ o, items }) => (
                  <tr key={o.id}>
                    <td>
                      <Link to={`/orders/${o.id}`}>
                        <strong>{o.number}</strong>
                      </Link>
                      {o.notes && <div className="muted small">{o.notes}</div>}
                    </td>
                    {admin && <td>{supplierName(o.supplierId)}</td>}
                    <td className="nowrap">{fmtDate(o.orderDate)}</td>
                    <td className="nowrap">{fmtDate(o.requiredBy)}</td>
                    <td className="num">{items.length}</td>
                    <td>
                      <ProgressBar statuses={items.map((i) => i.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}

export function ProgressBar({ statuses }: { statuses: string[] }) {
  if (!statuses.length) return <span className="muted">—</span>
  const counts = ITEM_STATUSES.map((s) => [s, statuses.filter((x) => x === s).length] as const).filter(([, n]) => n > 0)
  return (
    <div className="progress" title={counts.map(([s, n]) => `${n} ${STATUS_LABEL[s]}`).join(', ')}>
      {counts.map(([s, n]) => (
        <span key={s} className={`seg st-${s}`} style={{ flex: n }} />
      ))}
      <span className="progress-label">{counts.map(([s, n]) => `${n} ${STATUS_LABEL[s].toLowerCase()}`).join(' · ')}</span>
    </div>
  )
}
