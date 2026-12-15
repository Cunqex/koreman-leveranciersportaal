import { Link, useParams } from 'react-router-dom'
import { useData } from '../data/store'
import { Empty } from '../components/ui'
import { KOREMAN } from '../config'
import { KIND_LABEL, METHOD_LABEL, areaM2, fmtDate, itemTitle, sizeLabel } from '../lib/format'

export default function PackingList() {
  const { id } = useParams()
  const { db } = useData()
  const s = db.shipments.find((x) => x.id === id)
  if (!s) return <Empty>Shipment not found.</Empty>
  const supplier = db.suppliers.find((x) => x.id === s.supplierId)
  const items = db.items
    .filter((i) => i.shipmentId === s.id)
    .sort((a, b) => (a.packageNo ?? '').localeCompare(b.packageNo ?? '', undefined, { numeric: true }))
  const orderNo = (oid: string) => db.orders.find((o) => o.id === oid)?.number ?? ''
  const sum = (f: (i: (typeof items)[number]) => number) => items.reduce((t, i) => t + f(i), 0)
  const packages = new Set(items.map((i) => i.packageNo).filter(Boolean)).size

  return (
    <div className="doc">
      <div className="doc-toolbar no-print">
        <Link to={`/shipments/${s.id}`} className="btn">
          ← Back
        </Link>
        <button className="btn primary" onClick={() => window.print()}>
          Print / save as PDF
        </button>
      </div>
      <div className="paper">
        <div className="doc-head">
          <div>
            <h1>PACKING LIST</h1>
            <div>
              Shipment <strong>{s.reference}</strong>
            </div>
            <div>Date: {fmtDate(s.departureDate ?? s.createdAt.slice(0, 10))}</div>
          </div>
          <div className="right">
            <div>{METHOD_LABEL[s.method]}</div>
            {s.carrier && <div>Carrier: {s.carrier}</div>}
            {s.trackingNumber && <div>AWB / B/L: {s.trackingNumber}</div>}
          </div>
        </div>
        <div className="doc-parties">
          <div>
            <h3>Shipper</h3>
            <strong>{supplier?.name}</strong>
            {supplier?.address?.split('\n').map((l) => <div key={l}>{l}</div>)}
            {supplier?.country && <div>{supplier.country}</div>}
            {supplier?.phone && <div>Tel: {supplier.phone}</div>}
          </div>
          <div>
            <h3>Consignee</h3>
            <strong>{KOREMAN.name}</strong>
            {KOREMAN.addressLines.map((l) => (
              <div key={l}>{l}</div>
            ))}
            {KOREMAN.vat && <div>VAT: {KOREMAN.vat}</div>}
          </div>
        </div>
        <table className="doc-table">
          <thead>
            <tr>
              <th>Pkg</th>
              <th>Order</th>
              <th>Description</th>
              <th>Size</th>
              <th className="num">m²</th>
              <th className="num">Qty</th>
              <th className="num">Net kg</th>
              <th className="num">Gross kg</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td>{i.packageNo ?? ''}</td>
                <td>{orderNo(i.orderId)}</td>
                <td>
                  {KIND_LABEL[i.kind]}: {itemTitle(i)}
                  {i.customerReference && <div className="small">Ref: {i.customerReference}</div>}
                </td>
                <td>{sizeLabel(i)}</td>
                <td className="num">{areaM2(i) ? (areaM2(i) * i.quantity).toFixed(2) : ''}</td>
                <td className="num">{i.quantity}</td>
                <td className="num">{i.netWeightKg?.toFixed(1) ?? ''}</td>
                <td className="num">{i.grossWeightKg?.toFixed(1) ?? ''}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4}>
                Total: {packages} package(s), {items.length} line(s)
              </td>
              <td className="num">{sum((i) => areaM2(i) * i.quantity).toFixed(2)}</td>
              <td className="num">{sum((i) => i.quantity)}</td>
              <td className="num">{sum((i) => i.netWeightKg ?? 0).toFixed(1)}</td>
              <td className="num">{sum((i) => i.grossWeightKg ?? 0).toFixed(1)}</td>
            </tr>
          </tfoot>
        </table>
        {s.notes && <p>{s.notes}</p>}
        <p className="small muted">Generated with the Koreman Supplier Portal</p>
      </div>
    </div>
  )
}
