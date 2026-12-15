import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, useData } from '../data/store'
import { Card, Empty, Field, InvoiceBadge, PageHeader, useAction } from '../components/ui'
import { fmtDate, invoiceBalance, invoicePaid, invoiceState, invoiceTotal, money, today } from '../lib/format'

export default function InvoiceDetail() {
  const { id } = useParams()
  const { me, db, supplierName, userName } = useData()
  const nav = useNavigate()
  const { busy, run } = useAction()
  const inv = db.invoices.find((i) => i.id === id)
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today())
  const [ref, setRef] = useState('')
  if (!inv || !me) return <Empty>Invoice not found.</Empty>
  const admin = me.role === 'admin'
  const shipment = db.shipments.find((s) => s.id === inv.shipmentId)
  const balance = invoiceBalance(inv)
  const canEdit = admin || inv.payments.length === 0

  return (
    <>
      <PageHeader
        title={
          <>
            Invoice {inv.number} <InvoiceBadge state={invoiceState(inv)} />
          </>
        }
        subtitle={
          <>
            {admin && `${supplierName(inv.supplierId)} · `}dated {fmtDate(inv.date)} · due {fmtDate(inv.dueDate)}
            {shipment && (
              <>
                {' · shipment '}
                <Link to={`/shipments/${shipment.id}`}>{shipment.reference}</Link>
              </>
            )}
          </>
        }
        actions={
          <>
            <Link className="btn" to={`/invoices/${inv.id}/print`}>
              Print / PDF
            </Link>
            {canEdit && (
              <Link className="btn" to={`/invoices/${inv.id}/edit`}>
                Edit
              </Link>
            )}
            {inv.payments.length === 0 && (
              <button
                className="btn ghost danger"
                onClick={async () => {
                  if (!confirm(`Delete invoice ${inv.number}?`)) return
                  const ok = await run(() => api.deleteInvoice(inv.id), 'Invoice deleted')
                  if (ok !== undefined) nav('/invoices')
                }}
              >
                Delete
              </button>
            )}
          </>
        }
      />
      <div className="stats">
        <div className="stat">
          <div className="stat-value">{money(invoiceTotal(inv), inv.currency)}</div>
          <div className="stat-label">Total</div>
        </div>
        <div className="stat good">
          <div className="stat-value">{money(invoicePaid(inv), inv.currency)}</div>
          <div className="stat-label">Paid</div>
        </div>
        <div className={`stat ${balance > 0 ? 'warn' : ''}`}>
          <div className="stat-value">{money(balance, inv.currency)}</div>
          <div className="stat-label">Still to pay</div>
        </div>
      </div>

      <Card title="Lines">
        <div className="table-wrap">
          <table className="table">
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
                  <td>{l.itemId ? <Link to={`/items/${l.itemId}`}>{l.description}</Link> : l.description}</td>
                  <td className="num">{l.quantity}</td>
                  <td className="num">{money(l.unitPrice, inv.currency)}</td>
                  <td className="num">{money(l.quantity * l.unitPrice, inv.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {inv.notes && <p className="pad muted">{inv.notes}</p>}
      </Card>

      <Card title="Payments">
        {inv.payments.length === 0 ? (
          <Empty>No payments recorded yet.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Reference</th>
                <th className="num">Amount</th>
                <th>Recorded by</th>
                {admin && <th></th>}
              </tr>
            </thead>
            <tbody>
              {inv.payments.map((p) => (
                <tr key={p.id}>
                  <td>{fmtDate(p.date)}</td>
                  <td>{p.reference ?? '—'}</td>
                  <td className="num">{money(p.amount, inv.currency)}</td>
                  <td>{userName(p.createdBy)}</td>
                  {admin && (
                    <td className="right">
                      <button className="btn small ghost danger" onClick={() => confirm('Remove this payment?') && run(() => api.deletePayment(inv.id, p.id), 'Payment removed')}>
                        Remove
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {admin && balance > 0 && (
          <form
            className="grid4 pad"
            onSubmit={async (e) => {
              e.preventDefault()
              const ok = await run(() => api.addPayment(inv.id, { amount: Number(amount.replace(',', '.')), date, reference: ref || undefined }), 'Payment recorded')
              if (ok !== undefined) {
                setAmount('')
                setRef('')
              }
            }}
          >
            <Field label={`Amount (${inv.currency})`}>
              <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={balance.toFixed(2)} required />
            </Field>
            <Field label="Payment date">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </Field>
            <Field label="Reference">
              <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. bank transfer ID" />
            </Field>
            <div className="field">
              <span>&nbsp;</span>
              <div className="actions">
                <button type="button" className="btn" onClick={() => setAmount(balance.toFixed(2))}>
                  Full amount
                </button>
                <button className="btn primary" disabled={busy}>
                  Record payment
                </button>
              </div>
            </div>
          </form>
        )}
      </Card>
    </>
  )
}
