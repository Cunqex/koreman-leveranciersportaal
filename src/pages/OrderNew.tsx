import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, suggestOrderNumber, useData } from '../data/store'
import { Card, Empty, Field, PageHeader, useAction } from '../components/ui'
import { ItemEditor, emptyDraft, type ItemDraft } from '../components/ItemEditor'
import { today } from '../lib/format'

export default function OrderNew() {
  const { me, db } = useData()
  const nav = useNavigate()
  const { busy, run } = useAction()
  const [supplierId, setSupplierId] = useState(me?.role === 'supplier' ? me.supplierId ?? '' : db.suppliers[0]?.id ?? '')
  const [number, setNumber] = useState(suggestOrderNumber())
  const [orderDate, setOrderDate] = useState(today())
  const [requiredBy, setRequiredBy] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<ItemDraft[]>([emptyDraft()])

  if (me?.role !== 'admin') return <Empty>Only Koreman can create orders.</Empty>
  if (!db.suppliers.length) return <Empty>Add a supplier first under “Suppliers & accounts”.</Empty>
  const currency = db.suppliers.find((s) => s.id === supplierId)?.currency ?? 'EUR'

  async function submit(e: FormEvent) {
    e.preventDefault()
    const valid = items.filter((i) => i.design?.trim())
    const o = await run(
      () => api.createOrder({ supplierId, number, orderDate, requiredBy: requiredBy || undefined, notes: notes || undefined }, valid),
      'Order created',
    )
    if (o) nav(`/orders/${o.id}`)
  }

  return (
    <form onSubmit={submit}>
      <PageHeader title="New order" subtitle="The supplier sees this order immediately and can confirm it." />
      <Card title="Order">
        <div className="grid4">
          <Field label="Supplier *">
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
              {db.suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Order number *">
            <input value={number} onChange={(e) => setNumber(e.target.value)} required />
          </Field>
          <Field label="Order date">
            <input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} required />
          </Field>
          <Field label="Required by">
            <input type="date" value={requiredBy} onChange={(e) => setRequiredBy(e.target.value)} />
          </Field>
          <Field label="Notes for the supplier" wide>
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
          <ItemEditor value={it} currency={currency} onChange={(v) => setItems(items.map((x, i) => (i === idx ? v : x)))} />
        </Card>
      ))}

      <div className="actions">
        <button type="button" className="btn" onClick={() => setItems([...items, emptyDraft()])}>
          + Add rug / sample
        </button>
        <span className="spacer" />
        <button className="btn primary" disabled={busy}>
          Create order
        </button>
      </div>
    </form>
  )
}
