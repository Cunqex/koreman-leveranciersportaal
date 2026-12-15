import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../data/store'
import { Card, Empty, PageHeader, ShipmentBadge, Stat } from '../components/ui'
import { ItemsTable } from '../components/ItemsTable'
import { StatusDialog } from '../components/StatusDialog'
import { METHOD_LABEL, OPEN_STATUSES, fmtDate, fmtDateTime, invoiceBalance, isLate, money } from '../lib/format'
import type { Item } from '../types'

export default function Dashboard() {
  const { me, db, supplierName, userName } = useData()
  const [dialog, setDialog] = useState<string[] | null>(null)
  if (!me) return null
  const admin = me.role === 'admin'
  const items = db.items
  const count = (f: (i: Item) => boolean) => items.filter(f).length

  const awaiting = items.filter((i) => i.status === 'new')
  const late = items.filter(isLate)
  const readyNoShipment = items.filter((i) => i.status === 'ready' && !i.shipmentId)
  const noDate = items.filter((i) => ['confirmed', 'in_production'].includes(i.status) && !i.expectedReadyDate)
  const inTransit = db.shipments.filter((s) => s.status === 'shipped')

  const balances = new Map<string, number>()
  for (const inv of db.invoices) {
    const b = invoiceBalance(inv)
    if (b > 0) balances.set(inv.currency, (balances.get(inv.currency) ?? 0) + b)
  }
  const outstanding = [...balances.entries()].map(([c, v]) => money(v, c)).join(' + ') || money(0)

  const todo = admin ? late : [...awaiting, ...noDate.filter((i) => !awaiting.includes(i)), ...late.filter((i) => !awaiting.includes(i) && !noDate.includes(i))]

  return (
    <>
      <PageHeader
        title={admin ? 'Overview' : `Welcome, ${me.name}`}
        subtitle={admin ? 'Status of all rugs and samples at our suppliers' : 'Please keep the status of every Koreman order up to date here.'}
        actions={
          admin ? (
            <Link className="btn primary" to="/orders/new">
              + New order
            </Link>
          ) : (
            <Link className="btn primary" to="/shipments/new">
              + New shipment
            </Link>
          )
        }
      />

      <div className="stats">
        <Stat label="Awaiting confirmation" value={awaiting.length} tone={awaiting.length ? 'warn' : ''} to="/items?status=new" />
        <Stat label="Confirmed" value={count((i) => i.status === 'confirmed')} to="/items?status=confirmed" />
        <Stat label="In production" value={count((i) => i.status === 'in_production')} to="/items?status=in_production" />
        <Stat label="Late (past expected date)" value={late.length} tone={late.length ? 'bad' : ''} to="/items?late=1" />
        <Stat label="Ready, not shipped" value={readyNoShipment.length} tone={readyNoShipment.length ? 'good' : ''} to="/items?status=ready" />
        <Stat label="On the way" value={count((i) => i.status === 'shipped')} to="/items?status=shipped" />
        <Stat label={admin ? 'We still have to pay' : 'Koreman still has to pay'} value={outstanding} to="/invoices" />
      </div>

      {!admin && (
        <Card title="To do" actions={<span className="muted">{todo.length} item(s) need your input</span>}>
          {todo.length === 0 ? (
            <Empty>All items are up to date. Thank you!</Empty>
          ) : (
            <>
              <p className="muted small pad">
                Confirm new orders, give an expected ready date for items in production, and update items that are past their expected date.
              </p>
              <ItemsTable items={todo} onUpdate={(i) => setDialog([i.id])} />
            </>
          )}
        </Card>
      )}

      {readyNoShipment.length > 0 && (
        <Card
          title="Ready for shipment"
          actions={
            <Link className="btn small" to="/shipments/new">
              Put in a shipment
            </Link>
          }
        >
          <ItemsTable items={readyNoShipment} />
        </Card>
      )}

      {admin && (
        <Card title="Late items" actions={<span className="muted">Expected ready date has passed</span>}>
          {late.length === 0 ? <Empty>Nothing late right now.</Empty> : <ItemsTable items={late} />}
        </Card>
      )}

      <div className="two-col">
        <Card title="Shipments on the way">
          {inTransit.length === 0 ? (
            <Empty>No shipments in transit.</Empty>
          ) : (
            <ul className="list">
              {inTransit.map((s) => (
                <li key={s.id}>
                  <Link to={`/shipments/${s.id}`}>
                    <strong>{s.reference}</strong>
                  </Link>{' '}
                  <ShipmentBadge status={s.status} />
                  <div className="muted small">
                    {admin && supplierName(s.supplierId) + ' · '}
                    {METHOD_LABEL[s.method]} · {db.items.filter((i) => i.shipmentId === s.id).length} item(s) · ETA {fmtDate(s.etaDate)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Latest updates">
          {db.events.length === 0 ? (
            <Empty>No activity yet.</Empty>
          ) : (
            <ul className="list">
              {db.events.slice(0, 12).map((e) => (
                <li key={e.id}>
                  <EventLink e={e} /> <span className="muted small">— {userName(e.userId)}, {fmtDateTime(e.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {admin && <SupplierSummary />}

      {dialog && <StatusDialog ids={dialog} onClose={() => setDialog(null)} />}
    </>
  )
}

function EventLink({ e }: { e: { entity: string; entityId: string; text: string } }) {
  const { db } = useData()
  if (e.entity === 'item') {
    const it = db.items.find((i) => i.id === e.entityId)
    if (it)
      return (
        <span>
          <Link to={`/items/${it.id}`}>{it.design}</Link>: {e.text}
        </span>
      )
  }
  const path = e.entity === 'order' ? 'orders' : e.entity === 'shipment' ? 'shipments' : e.entity === 'invoice' ? 'invoices' : null
  if (path && (db as unknown as Record<string, { id: string }[]>)[path]?.some((x) => x.id === e.entityId)) return <Link to={`/${path}/${e.entityId}`}>{e.text}</Link>
  return <span>{e.text}</span>
}

function SupplierSummary() {
  const { db } = useData()
  return (
    <Card title="Per supplier">
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Supplier</th>
              <th className="num">Open items</th>
              <th className="num">Awaiting confirmation</th>
              <th className="num">Late</th>
              <th className="num">Ready</th>
              <th className="num">Outstanding</th>
              <th>Last update</th>
            </tr>
          </thead>
          <tbody>
            {db.suppliers.map((s) => {
              const its = db.items.filter((i) => i.supplierId === s.id)
              const bal = db.invoices.filter((i) => i.supplierId === s.id).reduce((t, i) => t + invoiceBalance(i), 0)
              const last = db.events.find((e) => e.supplierId === s.id)
              return (
                <tr key={s.id}>
                  <td>
                    <Link to={`/items?supplier=${s.id}`}>{s.name}</Link>
                  </td>
                  <td className="num">{its.filter((i) => OPEN_STATUSES.includes(i.status)).length}</td>
                  <td className="num">{its.filter((i) => i.status === 'new').length}</td>
                  <td className={`num ${its.some(isLate) ? 'late' : ''}`}>{its.filter(isLate).length}</td>
                  <td className="num">{its.filter((i) => i.status === 'ready').length}</td>
                  <td className="num">{money(bal, s.currency)}</td>
                  <td className="muted">{last ? fmtDateTime(last.at) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
