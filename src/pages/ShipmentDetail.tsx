import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, useData } from '../data/store'
import { Card, Empty, Field, Modal, PageHeader, ShipmentBadge, StatusBadge, useAction } from '../components/ui'
import { ItemsTable } from '../components/ItemsTable'
import { ShipmentFields } from './ShipmentNew'
import { METHOD_LABEL, fmtDate, itemTitle, sizeLabel, today } from '../lib/format'
import type { Item, Shipment, ShipmentStatus } from '../types'

export default function ShipmentDetail() {
  const { id } = useParams()
  const { me, db, supplierName } = useData()
  const nav = useNavigate()
  const { busy, run } = useAction()
  const [editing, setEditing] = useState<Partial<Shipment> | null>(null)
  const [adding, setAdding] = useState(false)
  const [statusDlg, setStatusDlg] = useState<ShipmentStatus | null>(null)
  const s = db.shipments.find((x) => x.id === id)
  if (!s || !me) return <Empty>Shipment not found.</Empty>
  const admin = me.role === 'admin'
  const items = db.items.filter((i) => i.shipmentId === s.id)
  const invoices = db.invoices.filter((i) => i.shipmentId === s.id)
  const locked = s.status === 'arrived' && !admin
  const totalGross = items.reduce((t, i) => t + (i.grossWeightKg ?? 0), 0)
  const totalNet = items.reduce((t, i) => t + (i.netWeightKg ?? 0), 0)
  const packages = new Set(items.map((i) => i.packageNo).filter(Boolean)).size

  return (
    <>
      <PageHeader
        title={
          <>
            Shipment {s.reference} <ShipmentBadge status={s.status} />
          </>
        }
        subtitle={
          <>
            {admin && `${supplierName(s.supplierId)} · `}
            {METHOD_LABEL[s.method]}
            {s.carrier && ` · ${s.carrier}`}
            {s.trackingNumber && ` · ${s.trackingNumber}`}
          </>
        }
        actions={
          <>
            {s.status === 'preparing' && (
              <button className="btn primary" onClick={() => setStatusDlg('shipped')}>
                Mark as shipped
              </button>
            )}
            {s.status === 'shipped' && (
              <button className="btn primary" onClick={() => setStatusDlg('arrived')}>
                Mark as arrived
              </button>
            )}
            <Link className="btn" to={`/shipments/${s.id}/packing-list`}>
              Packing list
            </Link>
            <Link className="btn" to={`/invoices/new?shipment=${s.id}`}>
              Create invoice
            </Link>
          </>
        }
      />

      {editing ? (
        <Card title="Edit shipment">
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const ok = await run(() => api.updateShipment(s.id, editing), 'Shipment saved')
              if (ok !== undefined) setEditing(null)
            }}
          >
            <ShipmentFields value={editing} onChange={setEditing} />
            <div className="actions end">
              {s.status === 'preparing' && (
                <button
                  type="button"
                  className="btn danger ghost"
                  onClick={async () => {
                    if (!confirm('Delete this shipment? The items go back to “Ready”.')) return
                    const ok = await run(() => api.deleteShipment(s.id), 'Shipment deleted')
                    if (ok !== undefined) nav('/shipments')
                  }}
                >
                  Delete shipment
                </button>
              )}
              {s.status !== 'preparing' && (
                <button type="button" className="btn ghost" onClick={() => run(() => api.setShipmentStatus(s.id, s.status === 'arrived' ? 'shipped' : 'preparing'), 'Status reverted')}>
                  Undo “{s.status}”
                </button>
              )}
              <span className="spacer" />
              <button type="button" className="btn" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="btn primary" disabled={busy}>
                Save
              </button>
            </div>
          </form>
        </Card>
      ) : (
        <Card
          title="Details"
          actions={
            !locked && (
              <button className="btn small" onClick={() => setEditing({ ...s })}>
                Edit
              </button>
            )
          }
        >
          <div className="facts">
            <div>
              <span>Departure</span>
              <strong>{fmtDate(s.departureDate)}</strong>
            </div>
            <div>
              <span>ETA</span>
              <strong>{fmtDate(s.etaDate)}</strong>
            </div>
            <div>
              <span>Arrived</span>
              <strong>{fmtDate(s.arrivedDate)}</strong>
            </div>
            <div>
              <span>Items</span>
              <strong>{items.length}</strong>
            </div>
            <div>
              <span>Packages</span>
              <strong>{packages || '—'}</strong>
            </div>
            <div>
              <span>Gross weight</span>
              <strong>{totalGross ? `${totalGross.toFixed(1)} kg` : '—'}</strong>
            </div>
            <div>
              <span>Invoices</span>
              <strong>
                {invoices.length
                  ? invoices.map((i) => (
                      <Link key={i.id} to={`/invoices/${i.id}`}>
                        {i.number}{' '}
                      </Link>
                    ))
                  : '—'}
              </strong>
            </div>
          </div>
          {s.notes && <p className="pad">{s.notes}</p>}
        </Card>
      )}

      <Card
        title="Contents & packing"
        actions={
          !locked && (
            <button className="btn small" onClick={() => setAdding(true)}>
              + Add items
            </button>
          )
        }
      >
        {items.length === 0 ? (
          <Empty>No items in this shipment yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Item</th>
                  <th>Size</th>
                  <th className="num">Qty</th>
                  <th>Status</th>
                  <th>Package no.</th>
                  <th>Net kg</th>
                  <th>Gross kg</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <PackingRow key={it.id} item={it} locked={locked} />
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={6} className="right muted">
                    Totals
                  </td>
                  <td>{totalNet ? totalNet.toFixed(1) : '—'}</td>
                  <td>{totalGross ? totalGross.toFixed(1) : '—'}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        {!locked && items.length > 0 && <p className="muted small pad">Fill in package number and weights; they appear on the packing list. Changes save when you leave the field.</p>}
      </Card>

      {adding && <AddItemsModal shipment={s} onClose={() => setAdding(false)} />}
      {statusDlg && <ShipStatusModal shipment={s} status={statusDlg} onClose={() => setStatusDlg(null)} />}
    </>
  )
}

function PackingRow({ item, locked }: { item: Item; locked: boolean }) {
  const { db } = useData()
  const { run } = useAction()
  const order = db.orders.find((o) => o.id === item.orderId)
  const save = (patch: Partial<Item>) => run(() => api.updatePacking(item.id, { packageNo: item.packageNo, netWeightKg: item.netWeightKg, grossWeightKg: item.grossWeightKg, ...patch }))
  const num = (v: string) => (v === '' ? undefined : Number(v.replace(',', '.')))
  return (
    <tr>
      <td className="nowrap">
        <Link to={`/orders/${item.orderId}`}>{order?.number}</Link>
      </td>
      <td>
        <Link to={`/items/${item.id}`}>{itemTitle(item)}</Link>
        {item.customerReference && <div className="muted small">{item.customerReference}</div>}
      </td>
      <td className="nowrap">{sizeLabel(item)}</td>
      <td className="num">{item.quantity}</td>
      <td>
        <StatusBadge status={item.status} />
      </td>
      <td>
        <input className="cell" disabled={locked} defaultValue={item.packageNo ?? ''} onBlur={(e) => e.target.value !== (item.packageNo ?? '') && save({ packageNo: e.target.value || undefined })} />
      </td>
      <td>
        <input className="cell" inputMode="decimal" disabled={locked} defaultValue={item.netWeightKg ?? ''} onBlur={(e) => num(e.target.value) !== item.netWeightKg && save({ netWeightKg: num(e.target.value) })} />
      </td>
      <td>
        <input className="cell" inputMode="decimal" disabled={locked} defaultValue={item.grossWeightKg ?? ''} onBlur={(e) => num(e.target.value) !== item.grossWeightKg && save({ grossWeightKg: num(e.target.value) })} />
      </td>
      <td className="right">
        {!locked && (
          <button className="btn small ghost danger" onClick={() => run(() => api.removeItemFromShipment(item.id), 'Removed from shipment')}>
            Remove
          </button>
        )}
      </td>
    </tr>
  )
}

function AddItemsModal({ shipment, onClose }: { shipment: Shipment; onClose: () => void }) {
  const { db } = useData()
  const { busy, run } = useAction()
  const candidates = db.items.filter((i) => i.supplierId === shipment.supplierId && !i.shipmentId && i.approval !== 'pending' && !['cancelled', 'delivered', 'shipped'].includes(i.status))
  const [sel, setSel] = useState<Set<string>>(new Set(candidates.filter((i) => i.status === 'ready').map((i) => i.id)))
  return (
    <Modal title={`Add items to ${shipment.reference}`} onClose={onClose}>
      {candidates.length === 0 ? (
        <Empty>No open items without a shipment.</Empty>
      ) : (
        <ItemsTable
          items={candidates}
          selected={sel}
          onToggle={(id) =>
            setSel((s) => {
              const n = new Set(s)
              if (n.has(id)) n.delete(id)
              else n.add(id)
              return n
            })
          }
          onToggleAll={(ids, on) => setSel(on ? new Set(ids) : new Set())}
        />
      )}
      <div className="actions end">
        <button className="btn" onClick={onClose}>
          Cancel
        </button>
        <button
          className="btn primary"
          disabled={busy || sel.size === 0}
          onClick={async () => {
            const ok = await run(() => api.addItemsToShipment(shipment.id, [...sel]), `${sel.size} item(s) added`)
            if (ok !== undefined) onClose()
          }}
        >
          Add {sel.size} item(s)
        </button>
      </div>
    </Modal>
  )
}

function ShipStatusModal({ shipment, status, onClose }: { shipment: Shipment; status: ShipmentStatus; onClose: () => void }) {
  const { busy, run } = useAction()
  const [date, setDate] = useState(status === 'shipped' ? shipment.departureDate ?? today() : today())
  const [eta, setEta] = useState(shipment.etaDate ?? '')
  const [tracking, setTracking] = useState(shipment.trackingNumber ?? '')
  return (
    <Modal title={status === 'shipped' ? 'Mark as shipped' : 'Mark as arrived'} onClose={onClose}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const ok = await run(async () => {
            if (status === 'shipped') await api.updateShipment(shipment.id, { departureDate: date, etaDate: eta || undefined, trackingNumber: tracking || undefined })
            await api.setShipmentStatus(shipment.id, status, date)
          }, status === 'shipped' ? 'Shipment marked as shipped' : 'Shipment marked as arrived')
          if (ok !== undefined) onClose()
        }}
      >
        <p className="muted">
          {status === 'shipped' ? 'All items in this shipment will show as “Shipped” to Koreman.' : 'All items in this shipment will show as “Delivered”.'}
        </p>
        <div className="grid2">
          <Field label={status === 'shipped' ? 'Departure date' : 'Arrival date'}>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          {status === 'shipped' && (
            <Field label="ETA Netherlands">
              <input type="date" value={eta} onChange={(e) => setEta(e.target.value)} />
            </Field>
          )}
          {status === 'shipped' && (
            <Field label="Tracking / AWB / B/L no.">
              <input value={tracking} onChange={(e) => setTracking(e.target.value)} />
            </Field>
          )}
        </div>
        <div className="actions end">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy}>
            Confirm
          </button>
        </div>
      </form>
    </Modal>
  )
}
