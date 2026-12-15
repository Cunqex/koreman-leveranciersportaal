import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, useData } from '../data/store'
import { Card, Empty, Field, PageHeader, useAction } from '../components/ui'
import { ItemsTable } from '../components/ItemsTable'
import { StatusDialog } from '../components/StatusDialog'
import { ItemEditor, emptyDraft, type ItemDraft } from '../components/ItemEditor'
import { ProgressBar } from './Orders'
import { fmtDate, itemAmount, money } from '../lib/format'

export default function OrderDetail() {
  const { id } = useParams()
  const { me, db, supplierName, userName } = useData()
  const nav = useNavigate()
  const { busy, run } = useAction()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [dialog, setDialog] = useState<string[] | null>(null)
  const [adding, setAdding] = useState<ItemDraft | null>(null)
  const [editing, setEditing] = useState(false)
  const order = db.orders.find((o) => o.id === id)
  if (!order || !me) return <Empty>Order not found.</Empty>
  const admin = me.role === 'admin'
  const items = db.items.filter((i) => i.orderId === order.id).sort((a, b) => a.lineNo - b.lineNo)
  const currency = db.suppliers.find((s) => s.id === order.supplierId)?.currency ?? 'EUR'
  const total = items.filter((i) => i.status !== 'cancelled').reduce((s, i) => s + itemAmount(i), 0)
  const sel = [...selected]
  const openIds = items.filter((i) => ['new'].includes(i.status)).map((i) => i.id)

  return (
    <>
      <PageHeader
        title={`Order ${order.number}`}
        subtitle={
          <>
            {admin && `${supplierName(order.supplierId)} · `}ordered {fmtDate(order.orderDate)}
            {order.requiredBy && ` · required by ${fmtDate(order.requiredBy)}`} · by {userName(order.createdBy)}
          </>
        }
        actions={
          <>
            {openIds.length > 0 && (
              <button className="btn primary" onClick={() => setDialog(openIds)}>
                Confirm {openIds.length === items.length ? 'whole order' : `${openIds.length} new item(s)`}
              </button>
            )}
            {admin && (
              <button className="btn" onClick={() => setEditing(!editing)}>
                Edit order
              </button>
            )}
          </>
        }
      />
      {order.notes && <div className="alert info">{order.notes}</div>}

      {editing && admin && (
        <Card title="Edit order">
          <form
            className="grid4"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              const ok = await run(
                () =>
                  api.updateOrder(order.id, {
                    number: String(f.get('number')),
                    orderDate: String(f.get('orderDate')),
                    requiredBy: String(f.get('requiredBy') || '') || undefined,
                    notes: String(f.get('notes') || '') || undefined,
                  }),
                'Order saved',
              )
              if (ok !== undefined) setEditing(false)
            }}
          >
            <Field label="Order number">
              <input name="number" defaultValue={order.number} required />
            </Field>
            <Field label="Order date">
              <input name="orderDate" type="date" defaultValue={order.orderDate} required />
            </Field>
            <Field label="Required by">
              <input name="requiredBy" type="date" defaultValue={order.requiredBy} />
            </Field>
            <Field label="Notes" wide>
              <input name="notes" defaultValue={order.notes} />
            </Field>
            <div className="actions wide">
              <button
                type="button"
                className="btn danger ghost"
                onClick={async () => {
                  if (!confirm(`Delete order ${order.number} and all its items?`)) return
                  const ok = await run(() => api.deleteOrder(order.id), 'Order deleted')
                  if (ok !== undefined) nav('/orders')
                }}
              >
                Delete order
              </button>
              <span className="spacer" />
              <button className="btn primary" disabled={busy}>
                Save
              </button>
            </div>
          </form>
        </Card>
      )}

      <Card
        title="Items"
        actions={
          <>
            <ProgressBar statuses={items.map((i) => i.status)} />
            {total > 0 && <span className="muted">Order value {money(total, currency)}</span>}
          </>
        }
      >
        {sel.length > 0 && (
          <div className="bulkbar">
            <strong>{sel.length} selected</strong>
            <button className="btn primary small" onClick={() => setDialog(sel)}>
              Change status
            </button>
            <button className="btn ghost small" onClick={() => setSelected(new Set())}>
              Clear
            </button>
          </div>
        )}
        {items.length === 0 ? (
          <Empty>No items on this order.</Empty>
        ) : (
          <ItemsTable
            items={items}
            hideOrder
            selected={selected}
            onToggle={(i) =>
              setSelected((s) => {
                const n = new Set(s)
                if (n.has(i)) n.delete(i)
                else n.add(i)
                return n
              })
            }
            onToggleAll={(ids, on) => setSelected(on ? new Set(ids) : new Set())}
            onUpdate={(i) => setDialog([i.id])}
          />
        )}
        {admin && !adding && (
          <div className="pad">
            <button className="btn small" onClick={() => setAdding(emptyDraft())}>
              + Add rug / sample
            </button>
          </div>
        )}
      </Card>

      {adding && (
        <Card title="Add item">
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const ok = await run(() => api.addItem(order.id, adding), 'Item added')
              if (ok !== undefined) setAdding(null)
            }}
          >
            <ItemEditor value={adding} onChange={setAdding} currency={currency} />
            <div className="actions end">
              <button type="button" className="btn" onClick={() => setAdding(null)}>
                Cancel
              </button>
              <button className="btn primary" disabled={busy}>
                Add item
              </button>
            </div>
          </form>
        </Card>
      )}

      {dialog && (
        <StatusDialog
          ids={dialog}
          onClose={(changed) => {
            setDialog(null)
            if (changed) setSelected(new Set())
          }}
        />
      )}
    </>
  )
}
