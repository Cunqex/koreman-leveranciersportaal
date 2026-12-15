import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useData } from '../data/store'
import { Card, Empty, InvoiceBadge, PageHeader, Stat } from '../components/ui'
import { fmtDate, invoiceBalance, invoicePaid, invoiceState, invoiceTotal, itemAmount, money } from '../lib/format'

export default function Invoices() {
  const { me, db, supplierName } = useData()
  const nav = useNavigate()
  const rowGo = (e: React.MouseEvent, to: string) => {
    if ((e.target as HTMLElement).closest('a,button,input,label,select')) return
    nav(to)
  }
  const [showPaid, setShowPaid] = useState(false)
  const admin = me?.role === 'admin'

  const byCurrency = (f: (inv: (typeof db.invoices)[number]) => number, filter = (_: (typeof db.invoices)[number]) => true) => {
    const m = new Map<string, number>()
    db.invoices.filter(filter).forEach((i) => m.set(i.currency, (m.get(i.currency) ?? 0) + f(i)))
    const parts = [...m.entries()].filter(([, v]) => Math.abs(v) > 0.005).map(([c, v]) => money(v, c))
    return parts.join(' + ') || money(0)
  }

  const invoicedItemIds = new Set(db.invoices.flatMap((i) => i.lines.map((l) => l.itemId).filter(Boolean)))
  const uninvoiced = db.items.filter((i) => ['ready', 'shipped', 'delivered'].includes(i.status) && !invoicedItemIds.has(i.id))
  const uninvoicedValue = new Map<string, number>()
  uninvoiced.forEach((i) => {
    const cur = db.suppliers.find((s) => s.id === i.supplierId)?.currency ?? 'EUR'
    uninvoicedValue.set(cur, (uninvoicedValue.get(cur) ?? 0) + itemAmount(i))
  })

  const rows = db.invoices
    .filter((i) => showPaid || invoiceState(i) !== 'paid')
    .sort((a, b) => b.date.localeCompare(a.date))

  return (
    <>
      <PageHeader
        title="Invoices & payments"
        subtitle={admin ? 'What we still have to pay our suppliers' : 'Your invoices to Koreman and what is still open'}
        actions={
          <Link className="btn primary" to="/invoices/new">
            + New invoice
          </Link>
        }
      />
      <div className="stats">
        <Stat label="Outstanding" value={byCurrency(invoiceBalance)} tone="warn" />
        <Stat label="Overdue" value={byCurrency(invoiceBalance, (i) => invoiceState(i) === 'overdue')} tone={db.invoices.some((i) => invoiceState(i) === 'overdue') ? 'bad' : ''} />
        <Stat label="Paid so far" value={byCurrency(invoicePaid)} tone="good" />
        <Stat
          label={`Ready/shipped but not invoiced (${uninvoiced.length})`}
          value={[...uninvoicedValue.entries()].map(([c, v]) => money(v, c)).join(' + ') || money(0)}
        />
      </div>
      <Card
        actions={
          <label className="checkbox">
            <input type="checkbox" checked={showPaid} onChange={(e) => setShowPaid(e.target.checked)} /> Show paid invoices
          </label>
        }
        title="Invoices"
      >
        {rows.length === 0 ? (
          <Empty>{db.invoices.length ? 'All invoices are paid.' : 'No invoices yet.'}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  {admin && <th>Supplier</th>}
                  <th>Date</th>
                  <th>Due</th>
                  <th className="num">Total</th>
                  <th className="num">Paid</th>
                  <th className="num">Balance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id} className="click" onClick={(e) => rowGo(e, `/invoices/${i.id}`)}>
                    <td>
                      <Link to={`/invoices/${i.id}`}>
                        <strong>{i.number}</strong>
                      </Link>
                    </td>
                    {admin && <td>{supplierName(i.supplierId)}</td>}
                    <td className="nowrap">{fmtDate(i.date)}</td>
                    <td className="nowrap">{fmtDate(i.dueDate)}</td>
                    <td className="num">{money(invoiceTotal(i), i.currency)}</td>
                    <td className="num">{money(invoicePaid(i), i.currency)}</td>
                    <td className="num">
                      <strong>{money(invoiceBalance(i), i.currency)}</strong>
                    </td>
                    <td>
                      <InvoiceBadge state={invoiceState(i)} />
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
