import { Link, useParams } from 'react-router-dom'
import { useData } from '../data/store'
import { Empty } from '../components/ui'
import { KOREMAN } from '../config'
import { fmtDate, invoiceBalance, invoicePaid, invoiceTotal, money } from '../lib/format'

export default function InvoicePrint() {
  const { id } = useParams()
  const { db } = useData()
  const inv = db.invoices.find((i) => i.id === id)
  if (!inv) return <Empty>Invoice not found.</Empty>
  const supplier = db.suppliers.find((s) => s.id === inv.supplierId)
  const shipment = db.shipments.find((s) => s.id === inv.shipmentId)
  const paid = invoicePaid(inv)
  return (
    <div className="doc">
      <div className="doc-toolbar no-print">
        <Link to={`/invoices/${inv.id}`} className="btn">
          ← Back
        </Link>
        <button className="btn primary" onClick={() => window.print()}>
          Print / save as PDF
        </button>
      </div>
      <div className="paper">
        <div className="doc-head">
          <div>
            <h1>INVOICE</h1>
            <div>
              No. <strong>{inv.number}</strong>
            </div>
            <div>Date: {fmtDate(inv.date)}</div>
            {inv.dueDate && <div>Due: {fmtDate(inv.dueDate)}</div>}
            {shipment && <div>Shipment: {shipment.reference}</div>}
          </div>
          <div className="right">
            <strong>{supplier?.name}</strong>
            {supplier?.address?.split('\n').map((l) => <div key={l}>{l}</div>)}
            {supplier?.country && <div>{supplier.country}</div>}
            {supplier?.email && <div>{supplier.email}</div>}
          </div>
        </div>
        <div className="doc-parties">
          <div>
            <h3>Bill to</h3>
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
              <th>Description</th>
              <th className="num">Qty / m²</th>
              <th className="num">Unit price</th>
              <th className="num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {inv.lines.map((l) => (
              <tr key={l.id}>
                <td>{l.description}</td>
                <td className="num">{l.quantity}</td>
                <td className="num">{money(l.unitPrice, inv.currency)}</td>
                <td className="num">{money(l.quantity * l.unitPrice, inv.currency)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="right">
                Total
              </td>
              <td className="num">
                <strong>{money(invoiceTotal(inv), inv.currency)}</strong>
              </td>
            </tr>
            {paid > 0 && (
              <>
                <tr>
                  <td colSpan={3} className="right">
                    Paid
                  </td>
                  <td className="num">− {money(paid, inv.currency)}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="right">
                    Balance due
                  </td>
                  <td className="num">
                    <strong>{money(invoiceBalance(inv), inv.currency)}</strong>
                  </td>
                </tr>
              </>
            )}
          </tfoot>
        </table>
        {inv.notes && <p>{inv.notes}</p>}
      </div>
    </div>
  )
}
