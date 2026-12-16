import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { IS_REMOTE, api, suggestOrderNumber, useData } from '../data/store'
import { Card, Empty, Field, PageHeader, useAction } from '../components/ui'
import { ItemEditor, emptyDraft, type ItemDraft } from '../components/ItemEditor'
import { today } from '../lib/format'

export default function OrderNew() {
  const { me, db } = useData()
  const nav = useNavigate()
  const { busy, run } = useAction()
  const [supplierId, setSupplierId] = useState(me?.role === 'supplier' ? me.supplierId ?? '' : db.suppliers[0]?.id ?? '')
  const isSupplier = me?.role === 'supplier'
  const [kind, setKind] = useState<'order' | 'proposal'>('order')
  const [number, setNumber] = useState(isSupplier ? '' : suggestOrderNumber())
  const [orderDate, setOrderDate] = useState(today())
  const [requiredBy, setRequiredBy] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<ItemDraft[]>([emptyDraft()])

  if (!me) return null
  if (!db.suppliers.length) return <Empty>Add a supplier first under “Suppliers & accounts”.</Empty>
  const currency = db.suppliers.find((s) => s.id === supplierId)?.currency ?? 'EUR'

  async function submit(e: FormEvent) {
    e.preventDefault()
    const valid = items.filter((i) => i.design?.trim())
    const o = await run(
      () => api.createOrder({ supplierId, number, kind, orderDate, requiredBy: requiredBy || undefined, notes: notes || undefined }, valid),
      isSupplier ? 'Sent to Koreman for approval' : 'Order created',
    )
    if (o) nav(`/orders/${o.id}`)
  }

  return (
    <form onSubmit={submit}>
      <PageHeader
        title={isSupplier ? (kind === 'proposal' ? 'New design proposal' : 'New order') : 'New order'}
        subtitle={
          isSupplier
            ? 'Koreman gets a notification on their dashboard and approves the items before production.'
            : 'The supplier sees this order immediately and can confirm it.'
        }
      />
      {isSupplier && (
        <Card title="What are you adding?">
          <div className="choice-row">
            <button type="button" className={`pick ${kind === 'order' ? 'active' : ''}`} onClick={() => setKind('order')}>
              <strong>Order from Koreman</strong>
              <small>Koreman ordered by email, phone or WhatsApp. Enter it here so the status can be tracked.</small>
            </button>
            <button
              type="button"
              className={`pick ${kind === 'proposal' ? 'active' : ''}`}
onClick={() => setKind('proposal')}
            >
              <strong>New design proposal</strong>
              <small>A new design or sample you want to show Koreman. Add photos after saving; Koreman approves or rejects it.</small>
            </button>
          </div>
        </Card>
      )}
      <Card title={kind === 'proposal' ? 'Proposal' : 'Order'}>
        <div className="grid4">
          {!isSupplier && (
          <Field label="Supplier *">
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
              {db.suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          )}
          <Field
            label={isSupplier ? (kind === 'proposal' ? 'Reference' : 'Koreman order / PO number') : IS_REMOTE ? 'Your reference' : 'Order number *'}
            hint={isSupplier || IS_REMOTE ? 'Leave empty to number it automatically' : undefined}
          >
            <input value={number} onChange={(e) => setNumber(e.target.value)} required={!isSupplier && !IS_REMOTE} />
          </Field>
          <Field label="Order date">
            <input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} required />
          </Field>
          <Field label="Required by">
            <input type="date" value={requiredBy} onChange={(e) => setRequiredBy(e.target.value)} />
          </Field>
          <Field label={isSupplier ? 'Notes for Koreman' : 'Notes for the supplier'} wide>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      </Card>

      {items.map((it, idx) => (
        <Card
          key={idx}
          title={`Item ${idx + 1}`}
          actions={
            <>
              <button type="button" className="btn small ghost" onClick={() => setItems([...items.slice(0, idx + 1), { ...it }, ...items.slice(idx + 1)])}>
                Duplicate
              </button>
              {items.length > 1 && (
                <button type="button" className="btn small ghost danger" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                  Remove
                </button>
              )}
            </>
          }
        >
          <ItemEditor value={it} currency={currency} admin={!isSupplier} onChange={(v) => setItems(items.map((x, i) => (i === idx ? v : x)))} />
        </Card>
      ))}

      <div className="actions">
        <button type="button" className="btn" onClick={() => setItems([...items, emptyDraft()])}>
          + Add rug / sample
        </button>
        <span className="spacer" />
        <button className="btn primary" disabled={busy}>
          {isSupplier ? 'Send to Koreman for approval' : 'Create order'}
        </button>
      </div>
    </form>
  )
}
