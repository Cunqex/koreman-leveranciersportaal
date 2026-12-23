import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, useData } from '../data/store'
import { Card, Empty, Field, ItemStatusBadge, PageHeader, useAction } from '../components/ui'
import { DateDialog, StatusDialog } from '../components/StatusDialog'
import { Messages } from '../components/Messages'
import { ItemEditor, type ItemDraft } from '../components/ItemEditor'
import { CadList, CadUpload, PhotoGallery, PhotoUpload } from '../components/Photos'
import { KIND_LABEL, areaM2, fmtDate, fmtDateTime, isLate, itemAmount, itemTitle, money, shapeLabel, sizeLabel } from '../lib/format'

export default function ItemDetail() {
  const { id } = useParams()
  const { me, db, supplierName, userName } = useData()
  const nav = useNavigate()
  const [dialog, setDialog] = useState(false)
  const [dateDialog, setDateDialog] = useState(false)
  const [editing, setEditing] = useState<ItemDraft | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const { busy, run } = useAction()
  const item = db.items.find((i) => i.id === id)
  if (!item || !me) return <Empty>Item not found.</Empty>
  const admin = me.role === 'admin'
  const order = db.orders.find((o) => o.id === item.orderId)
  const shipment = db.shipments.find((s) => s.id === item.shipmentId)
  const supplier = db.suppliers.find((s) => s.id === item.supplierId)
  const currency = supplier?.currency ?? 'EUR'
  const events = db.events.filter((e) => e.entity === 'item' && e.entityId === item.id)
  const invoiceLines = db.invoices.flatMap((inv) => inv.lines.filter((l) => l.itemId === item.id).map(() => inv))
  const pending = item.approval === 'pending'
  const canUpdate = !item.preOrder && item.status !== 'cancelled' && (admin || (!['shipped', 'delivered'].includes(item.status) && !pending))
  const cads = (item.photos ?? []).filter((p) => p.kind === 'cad')
  const photoCount = (item.photos?.length ?? 0) - cads.length
  const specLines = (item.description ?? '').split('\n').filter((l) => l.trim())
  const canEditDetails = !item.managed && (admin || pending)

  const steps: [string, string | undefined, boolean][] = [
    ['Ordered', order?.orderDate, true],
    ['Confirmed', item.confirmedDate, !!item.confirmedDate],
    ['Production started', item.productionStartDate, !!item.productionStartDate],
    ['Ready', item.readyDate, !!item.readyDate],
    ['Shipped', shipment?.departureDate, !!shipment && shipment.status !== 'preparing'],
    ['Arrived', shipment?.arrivedDate, shipment?.status === 'arrived'],
  ]

  return (
    <>
      <PageHeader
        title={
          <>
            {itemTitle(item) || 'Unnamed item'} <ItemStatusBadge item={item} />
          </>
        }
        subtitle={
          <>
            <Link to={`/orders/${item.orderId}`}>{order?.number}</Link> line {item.lineNo}
            {admin && ` · ${supplierName(item.supplierId)}`}
            {item.customerReference && ` · for ${item.customerReference}`}
          </>
        }
        actions={
          <>
            {canUpdate && (
              <button className="btn primary" onClick={() => setDialog(true)}>
                Update status
              </button>
            )}
            {admin && pending && (
              <>
                <button className="btn primary" onClick={() => run(() => api.approveItems([item.id]), 'Approved')}>
                  Approve
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    const reason = prompt('Reason for rejecting (visible to the supplier):') ?? undefined
                    run(() => api.rejectItems([item.id], reason || undefined), 'Rejected')
                  }}
                >
                  Reject
                </button>
              </>
            )}
            {canEditDetails && !editing && (
              <button className="btn" onClick={() => setEditing({ ...item })}>
                Edit details
              </button>
            )}
          </>
        }
      />

      {pending && (
        <div className="alert warn">
          {admin
            ? `Added by ${userName(item.createdBy)}. Check the details and photos, then approve or reject.`
            : 'Waiting for Koreman to approve this item. You can still change the details and add photos.'}
        </div>
      )}
      {item.preOrder && (
        <div className="alert warn">
          {admin
            ? 'This purchase order is not placed yet (concept in the stock system). A CAD is optional: wait for the CAD of the supplier, upload your own, or choose "No CAD needed" below. You can place the order in the stock system at any time.'
            : item.cad === 'approved'
              ? 'Koreman approved the CAD. Please wait for the official purchase order before you start production.'
              : item.cad === 'notNeeded'
                ? 'Koreman does not need a CAD for this item. Please wait for the official purchase order before you start production.'
                : 'This order is not placed yet. Koreman first needs the CAD (design drawing). Please upload it below; Koreman will approve it or ask for changes.'}
        </div>
      )}
      {item.approval === 'rejected' && <div className="alert error">Rejected by Koreman{item.koremanNote ? `: ${item.koremanNote}` : '.'}</div>}

      <Card title="Progress">
        <ol className="timeline">
          {steps.map(([label, date, done]) => (
            <li key={label} className={done ? 'done' : ''}>
              <span className="dot" />
              <strong>{label}</strong>
              <span className="muted small">{done ? fmtDate(date) : '—'}</span>
            </li>
          ))}
        </ol>
        {item.expectedReadyDate && !item.readyDate && (
          <p className={`pad ${isLate(item) ? 'late' : ''}`}>
            Expected ready: <strong>{fmtDate(item.expectedReadyDate)}</strong>
            {isLate(item) && ' — this date has passed'}
          </p>
        )}
        {canUpdate && !item.readyDate && ['confirmed', 'in_production', 'on_hold', 'new'].includes(item.status) && (
          <p className="pad">
            <button className="btn small" onClick={() => setDateDialog(true)}>
              {item.expectedReadyDate ? 'Change expected date' : 'Set expected date'}
            </button>
          </p>
        )}
      </Card>

      {(item.preOrder || cads.length > 0 || item.managed) && (
        <Card title={`CAD / design drawing${cads.length ? ` (${cads.length})` : ''}`} 
          actions={
            item.status !== 'cancelled' && (
              <>
                {admin && item.preOrder && cads.length === 0 && (
                  <button
                    className="btn small"
                    disabled={busy}
                    onClick={() => run(() => api.setCadNeeded([item.id], item.cad === 'notNeeded'), item.cad === 'notNeeded' ? 'CAD requested' : 'No CAD needed')}
                  >
                    {item.cad === 'notNeeded' ? 'Ask for a CAD after all' : 'No CAD needed'}
                  </button>
                )}
                <CadUpload item={item} label={admin ? '+ Upload own CAD' : undefined} />
              </>
            )
          }
        >
          <CadList item={item} />
        </Card>
      )}

      <Card title={`Photos${photoCount ? ` (${photoCount})` : ''}`} actions={<PhotoUpload item={item} />}>
        <PhotoGallery item={item} />
      </Card>

      {editing ? (
        <Card title="Edit item">
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const ok = await run(() => api.updateItem(item.id, editing), 'Item saved')
              if (ok !== undefined) setEditing(null)
            }}
          >
            <ItemEditor value={editing} onChange={setEditing} currency={currency} admin={admin} />
            <div className="actions end">
              <button
                type="button"
                className="btn danger ghost"
                onClick={async () => {
                  if (!confirm('Delete this item?')) return
                  const ok = await run(() => api.deleteItem(item.id), 'Item deleted')
                  if (ok !== undefined) nav(`/orders/${item.orderId}`)
                }}
              >
                Delete item
              </button>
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
        <div className="two-col">
          <Card title="Details">
            <dl className="dl">
              {item.managed && specLines.length > 0 && (
                <>
                  <dt>Specification</dt>
                  <dd className="spec">
                    {specLines.map((l, i) => (
                      <div key={i}>{l}</div>
                    ))}
                  </dd>
                </>
              )}
              <dt>Type</dt>
              <dd>{KIND_LABEL[item.kind]}</dd>
              <dt>Design</dt>
              <dd>{item.design}</dd>
              <dt>Quality</dt>
              <dd>{item.quality ?? '—'}</dd>
              <dt>Composition</dt>
              <dd>{item.composition ?? '—'}</dd>
              <dt>Colour</dt>
              <dd>{item.color ?? '—'}</dd>
              <dt>Shape</dt>
              <dd>{shapeLabel(item) ?? '—'}</dd>
              <dt>Size</dt>
              <dd>
                {sizeLabel(item)} {areaM2(item) > 0 && <span className="muted">({areaM2(item)} m²)</span>}
              </dd>
              <dt>Quantity</dt>
              <dd>{item.quantity}</dd>
              <dt>Price</dt>
              <dd>
                {item.unitPrice != null ? (
                  <>
                    {money(item.unitPrice, currency)} per {item.pricingUnit === 'm2' ? 'm²' : 'piece'} · total {money(itemAmount(item), currency)}
                  </>
                ) : (
                  '—'
                )}
              </dd>
              <dt>Customer ref.</dt>
              <dd>{item.customerReference ?? '—'}</dd>
              <dt>Shipment</dt>
              <dd>{shipment ? <Link to={`/shipments/${shipment.id}`}>{shipment.reference}</Link> : '—'}</dd>
              <dt>Invoice</dt>
              <dd>
                {invoiceLines.length
                  ? invoiceLines.map((inv) => (
                      <Link key={inv.id} to={`/invoices/${inv.id}`}>
                        {inv.number}{' '}
                      </Link>
                    ))
                  : '—'}
              </dd>
            </dl>
          </Card>
          <Card title="Notes">
            <div className="card-body">
            {item.koremanNote && (
              <div className="alert info">
                <strong>{item.managed && admin ? 'Internal note (not visible to the supplier):' : 'Koreman instructions:'}</strong> {item.koremanNote}
              </div>
            )}
            {note === null ? (
              <>
                <p>{item.supplierNote ? <>💬 {item.supplierNote}</> : <span className="muted">No note from the supplier.</span>}</p>
                <button className="btn small" onClick={() => setNote(item.supplierNote ?? '')}>
                  {admin ? 'Edit supplier note' : 'Add / edit note'}
                </button>
              </>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const ok = await run(() => api.updateItem(item.id, { supplierNote: note || undefined }), 'Note saved')
                  if (ok !== undefined) setNote(null)
                }}
              >
                <Field label="Supplier note">
                  <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
                </Field>
                <div className="actions end">
                  <button type="button" className="btn" onClick={() => setNote(null)}>
                    Cancel
                  </button>
                  <button className="btn primary" disabled={busy}>
                    Save note
                  </button>
                </div>
              </form>
            )}
            </div>
          </Card>
        </div>
      )}

      <Card title={`Messages${item.messages?.length ? ` (${item.messages.length})` : ''}`}>
        <div className="card-body">
          <Messages item={item} />
        </div>
      </Card>

      <Card title="History">
        {events.length === 0 ? (
          <Empty>No changes recorded yet.</Empty>
        ) : (
          <ul className="list">
            {events.map((e) => (
              <li key={e.id}>
                {e.text} <span className="muted small">— {userName(e.userId)}, {fmtDateTime(e.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {dialog && <StatusDialog ids={[item.id]} onClose={() => setDialog(false)} />}
      {dateDialog && <DateDialog item={item} onClose={() => setDateDialog(false)} />}
    </>
  )
}
