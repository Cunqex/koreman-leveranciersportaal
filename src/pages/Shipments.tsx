import { Link, useNavigate } from 'react-router-dom'
import { useData } from '../data/store'
import { Card, Empty, PageHeader, ShipmentBadge } from '../components/ui'
import { METHOD_LABEL, fmtDate } from '../lib/format'

export default function Shipments() {
  const { me, db, supplierName } = useData()
  const nav = useNavigate()
  const rowGo = (e: React.MouseEvent, to: string) => {
    if ((e.target as HTMLElement).closest('a,button,input,label,select')) return
    nav(to)
  }
  const admin = me?.role === 'admin'
  const rows = [...db.shipments].sort((a, b) => {
    const order = { preparing: 0, shipped: 1, arrived: 2 }
    return order[a.status] - order[b.status] || (b.departureDate ?? b.createdAt).localeCompare(a.departureDate ?? a.createdAt)
  })
  return (
    <>
      <PageHeader
        title="Shipments"
        subtitle="Which rugs and samples travel together to the Netherlands"
        actions={
          <Link className="btn primary" to="/shipments/new">
            + New shipment
          </Link>
        }
      />
      <Card>
        {rows.length === 0 ? (
          <Empty>No shipments yet. When items are ready, create a shipment and add them to it.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Reference</th>
                  {admin && <th>Supplier</th>}
                  <th>Method</th>
                  <th>Status</th>
                  <th className="num">Items</th>
                  <th>Departure</th>
                  <th>ETA</th>
                  <th>Tracking</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => {
                  const items = db.items.filter((i) => i.shipmentId === s.id)
                  return (
                    <tr key={s.id} className="click" onClick={(e) => rowGo(e, `/shipments/${s.id}`)}>
                      <td>
                        <Link to={`/shipments/${s.id}`}>
                          <strong>{s.reference}</strong>
                        </Link>
                      </td>
                      {admin && <td>{supplierName(s.supplierId)}</td>}
                      <td>{METHOD_LABEL[s.method]}</td>
                      <td>
                        <ShipmentBadge status={s.status} />
                      </td>
                      <td className="num">{items.length}</td>
                      <td className="nowrap">{fmtDate(s.departureDate)}</td>
                      <td className="nowrap">{s.status === 'arrived' ? <span className="muted">arrived {fmtDate(s.arrivedDate)}</span> : fmtDate(s.etaDate)}</td>
                      <td>{[s.carrier, s.trackingNumber].filter(Boolean).join(' ') || '—'}</td>
                      <td className="right">
                        <Link className="btn small ghost" to={`/shipments/${s.id}/packing-list`}>
                          Packing list
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
