import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../data/store'
import { CadBadge, Card, Empty, PageHeader, Stat, useAction } from '../components/ui'
import { api } from '../data/store'
import { ItemsTable } from '../components/ItemsTable'
import { StatusDialog } from '../components/StatusDialog'
import { METHOD_LABEL, OPEN_STATUSES, unreadMessages, STATUS_LABEL, fmtDate, fmtDateTime, invoiceBalance, isLate, money } from '../lib/format'
import type { Item, ItemStatus } from '../types'

export default function Dashboard() {
  const { me, db, supplierName, userName } = useData()
  const [dialog, setDialog] = useState<string[] | null>(null)
  const { run } = useAction()
  if (!me) return null
  const admin = me.role === 'admin'
  const items = db.items
  const count = (f: (i: Item) => boolean) => items.filter(f).length

  const pendingApproval = items.filter((i) => i.approval === 'pending')
  const withUnread = items.filter((i) => unreadMessages(i, me) > 0)
  const cadTodo = items.filter((i) => i.status !== 'cancelled' && (admin ? i.cad === 'pending' : i.cad === 'requested' || i.cad === 'rejected'))
  const awaiting = items.filter((i) => i.status === 'new' && i.approval !== 'pending' && !i.preOrder)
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

  const attention = admin
    ? [...awaiting, ...late.filter((i) => !awaiting.includes(i))]
    : [...awaiting, ...noDate.filter((i) => !awaiting.includes(i)), ...late.filter((i) => !awaiting.includes(i) && !noDate.includes(i))]
  const openCount = items.filter((i) => OPEN_STATUSES.includes(i.status)).length
  const statusRows: [ItemStatus, number][] = (['new', 'confirmed', 'in_production', 'on_hold', 'ready', 'shipped'] as ItemStatus[]).map((s) => [s, count((i) => i.status === s)])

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
        <Stat label="Open items" value={openCount} to="/items" />
        <Stat label={pendingApproval.length && admin ? `Need attention (${pendingApproval.length} to approve)` : 'Need attention'} value={attention.length + (admin ? pendingApproval.length : 0)} tone={late.length ? 'bad' : ''} to={late.length ? '/items?late=1' : '/items?status=new'} />
        <Stat label="On the way" value={count((i) => i.status === 'shipped')} to="/shipments" />
        <Stat label={admin ? 'Still to pay' : 'Koreman still has to pay'} value={outstanding} to="/invoices" />
      </div>

      {pendingApproval.length > 0 && (
        <Card
          title={admin ? `Waiting for your approval (${pendingApproval.length})` : `Waiting for Koreman's approval (${pendingApproval.length})`}
          actions={
            admin && (
              <button className="btn small primary" onClick={() => run(() => api.approveItems(pendingApproval.map((i) => i.id)), 'All approved')}>
                Approve all
              </button>
            )
          }
        >
          <ul className="compact-list">
            {pendingApproval.map((i) => (
              <li key={i.id}>
                <span>
                  <Link to={`/items/${i.id}`}>{[i.design, i.quality, i.color].filter(Boolean).join(' · ')}</Link>
                  <span className="muted small">
                    {' · '}
                    {db.orders.find((o) => o.id === i.orderId)?.number}
                    {admin && ' · ' + supplierName(i.supplierId)}
                    {i.photos?.length ? ` · ${i.photos.length} photo(s)` : ''}
                  </span>
                </span>
                {admin ? (
                  <span className="nowrap">
                    <button className="btn small" onClick={() => run(() => api.approveItems([i.id]), 'Approved')}>
                      Approve
                    </button>{' '}
                    <button
                      className="btn small ghost danger"
                      onClick={() => {
                        const reason = prompt('Reason for rejecting (visible to the supplier):') ?? undefined
                        run(() => api.rejectItems([i.id], reason || undefined), 'Rejected')
                      }}
                    >
                      Reject
                    </button>
                  </span>
                ) : (
                  <span className="badge st-new">Awaiting approval</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {withUnread.length > 0 && (
        <Card title={`New messages (${withUnread.length})`}>
          <ul className="compact-list">
            {withUnread.map((i) => (
              <li key={i.id}>
                <span>
                  <Link to={`/items/${i.id}`}>{[i.design, i.color].filter(Boolean).join(' · ')}</Link>
                  <span className="muted small">
                    {' · '}
                    {db.orders.find((o) => o.id === i.orderId)?.number}
                    {admin && ' · ' + supplierName(i.supplierId)}
                    {' · “'}
                    {(i.messages?.at(-1)?.text ?? '').slice(0, 80)}
                    {'”'}
                  </span>
                </span>
                <Link className="btn small" to={`/items/${i.id}`}>
                  Read and reply
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {cadTodo.length > 0 && (
        <Card title={admin ? `CADs to approve (${cadTodo.length})` : `CADs Koreman is waiting for (${cadTodo.length})`}>
          <ul className="compact-list">
            {cadTodo.map((i) => (
              <li key={i.id}>
                <span>
                  <Link to={`/items/${i.id}`}>{[i.design, i.quality, i.color].filter(Boolean).join(' · ')}</Link>
                  <span className="muted small">
                    {' · '}
                    {db.orders.find((o) => o.id === i.orderId)?.number}
                    {admin && ' · ' + supplierName(i.supplierId)}
                  </span>
                </span>
                <span className="nowrap">
                  <CadBadge state={i.cad!} />{' '}
                  <Link className="btn small" to={`/items/${i.id}`}>
                    {admin ? 'Review' : 'Upload CAD'}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card
        title="Needs attention"
        actions={<span className="section-note">{admin ? 'Awaiting confirmation or past the expected ready date' : 'Confirm new orders and keep expected dates up to date'}</span>}
      >
        {attention.length === 0 ? <Empty>Everything is up to date.</Empty> : <ItemsTable items={attention} onUpdate={admin ? undefined : (i) => setDialog([i.id])} />}
      </Card>

      <div className="two-col">
        <Card title="By status">
          <ul className="compact-list">
            {statusRows.map(([s, n]) => (
              <li key={s}>
                <Link to={`/items?status=${s}`}>{STATUS_LABEL[s]}</Link>
                <span className="count">{n}</span>
              </li>
            ))}
          </ul>
          {readyNoShipment.length > 0 && (
            <p className="pad section-note">
              {readyNoShipment.length} ready item(s) are not in a shipment yet. <Link to="/shipments/new">Create shipment</Link>
            </p>
          )}
        </Card>
        <Card title="Shipments on the way">
          {inTransit.length === 0 ? (
            <Empty>No shipments in transit.</Empty>
          ) : (
            <ul className="compact-list">
              {inTransit.map((s) => (
                <li key={s.id}>
                  <span>
                    <Link to={`/shipments/${s.id}`}>{s.reference}</Link>
                    <span className="muted small">
                      {' · '}
                      {admin && supplierName(s.supplierId) + ' · '}
                      {METHOD_LABEL[s.method]} · {db.items.filter((i) => i.shipmentId === s.id).length} item(s)
                    </span>
                  </span>
                  <span className="muted small nowrap">ETA {fmtDate(s.etaDate)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {admin && <SupplierSummary />}

      <Card title="Latest updates">
        {db.events.length === 0 ? (
          <Empty>No activity yet.</Empty>
        ) : (
          <ul className="compact-list">
            {db.events.slice(0, 8).map((e) => (
              <li key={e.id}>
                <EventLink e={e} />
                <span className="muted small nowrap">
                  {userName(e.userId)} · {fmtDateTime(e.at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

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
            {db.suppliers.filter((s) => s.inPortal !== false).map((s) => {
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
