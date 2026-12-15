import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, useData } from '../data/store'
import { Card, Empty, Field, PageHeader, StatusBadge, useAction } from '../components/ui'
import { addDays, areaM2, itemTitle, money, sizeLabel, today } from '../lib/format'
import type { InvoiceLine, Item } from '../types'

function lineFromItem(i: Item): InvoiceLine {
  const area = areaM2(i)
  const perM2 = i.pricingUnit === 'm2' && area > 0
  return {
    id: '',
    itemId: i.id,
    description: `${itemTitle(i)} · ${sizeLabel(i)}${perM2 ? ` (${i.quantity > 1 ? i.quantity + ' × ' : ''}${area} m²)` : ''}${i.customerReference ? ` · ref ${i.customerReference}` : ''}`,
    quantity: perM2 ? Math.round(area * i.quantity * 100) / 100 : i.quantity,
    unitPrice: i.unitPrice ?? 0,
  }
}

export default function InvoiceEdit() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { me, db } = useData()
  const nav = useNavigate()
  const { busy, run } = useAction()
  const existing = id ? db.invoices.find((i) => i.id === id) : undefined
  const shipmentParam = params.get('shipment')
  const fromShipment = shipmentParam ? db.shipments.find((s) => s.id === shipmentParam) : undefined

  const initialSupplier = existing?.supplierId ?? fromShipment?.supplierId ?? (me?.role === 'supplier' ? me.supplierId : db.suppliers[0]?.id) ?? ''
  const supplierOf = (sid: string) => db.suppliers.find((s) => s.id === sid)
  const invoicedIds = useMemo(
    () => new Set(db.invoices.filter((i) => i.id !== existing?.id).flatMap((i) => i.lines.map((l) => l.itemId).filter(Boolean) as string[])),
    [db.invoices, existing?.id],
  )

  const [supplierId, setSupplierId] = useState(initialSupplier)
  const [number, setNumber] = useState(existing?.number ?? '')
  const [date, setDate] = useState(existing?.date ?? today())
  const [dueDate, setDueDate] = useState(existing?.dueDate ?? addDays(today(), supplierOf(initialSupplier)?.paymentTermsDays ?? 30))
  const [currency, setCurrency] = useState(existing?.currency ?? supplierOf(initialSupplier)?.currency ?? 'EUR')
  const [shipmentId, setShipmentId] = useState(existing?.shipmentId ?? fromShipment?.id ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [lines, setLines] = useState<InvoiceLine[]>(() => {
    if (existing) return existing.lines.map((l) => ({ ...l }))
    if (fromShipment) return db.items.filter((i) => i.shipmentId === fromShipment.id && !invoicedIds.has(i.id)).map(lineFromItem)
    return []
  })
  const [picking, setPicking] = useState(false)

  if (!me) return null
  if (existing && me.role === 'supplier' && existing.payments.length) return <Empty>This invoice already has payments and can only be changed by Koreman.</Empty>

  const used = new Set(lines.map((l) => l.itemId).filter(Boolean))
  const candidates = db.items.filter((i) => i.supplierId === supplierId && i.status !== 'cancelled' && !invoicedIds.has(i.id) && !used.has(i.id))
  const total = lines.reduce((t, l) => t + (l.quantity || 0) * (l.unitPrice || 0), 0)
  const setLine = (idx: number, patch: Partial<InvoiceLine>) => setLines(lines.map((l, i) => (i === idx ? { ...l, ...patch } : l)))
  const numVal = (s: string) => (s === '' ? 0 : Number(s.replace(',', '.')))

  async function submit(e: FormEvent) {
    e.preventDefault()
    const inv = await run(
      () => api.saveInvoice({ id: existing?.id, supplierId, number: number.trim(), date, dueDate: dueDate || undefined, currency, shipmentId: shipmentId || null, notes: notes || undefined, lines }),
      existing ? 'Invoice saved' : 'Invoice created',
    )
    if (inv) nav(`/invoices/${inv.id}`)
  }

  return (
    <form onSubmit={submit}>
      <PageHeader title={existing ? `Edit invoice ${existing.number}` : 'New invoice'} subtitle="Pick the rugs/samples you are invoicing; prices come from the order." />
      <Card title="Invoice">
        <div className="grid4">
          {me.role === 'admin' && (
            <Field label="Supplier">
              <select
                value={supplierId}
                disabled={!!existing}
                onChange={(e) => {
                  setSupplierId(e.target.value)
                  setCurrency(supplierOf(e.target.value)?.currency ?? 'EUR')
                  setLines([])
                  setShipmentId('')
                }}
              >
                {db.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Invoice number *">
            <input value={number} onChange={(e) => setNumber(e.target.value)} required />
          </Field>
          <Field label="Invoice date">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label="Due date">
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
          <Field label="Currency">
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {['EUR', 'USD', 'GBP', 'INR'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Shipment">
            <select value={shipmentId} onChange={(e) => setShipmentId(e.target.value)}>
              <option value="">—</option>
              {db.shipments
                .filter((s) => s.supplierId === supplierId)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.reference}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Notes / bank details" wide>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card
        title="Lines"
        actions={
          <>
            <button type="button" className="btn small" onClick={() => setPicking(!picking)}>
              + Add rugs / samples ({candidates.length})
            </button>
            <button type="button" className="btn small ghost" onClick={() => setLines([...lines, { id: '', itemId: null, description: '', quantity: 1, unitPrice: 0 }])}>
              + Free line (freight, etc.)
            </button>
          </>
        }
      >
        {picking && (
          <div className="picker">
            {candidates.length === 0 ? (
              <Empty>Everything for this supplier is already invoiced.</Empty>
            ) : (
              <table className="table">
                <tbody>
                  {candidates.map((i) => (
                    <tr key={i.id}>
                      <td>{db.orders.find((o) => o.id === i.orderId)?.number}</td>
                      <td>{itemTitle(i)}</td>
                      <td>{sizeLabel(i)}</td>
                      <td>
                        <StatusBadge status={i.status} />
                      </td>
                      <td className="right">
                        <button type="button" className="btn small" onClick={() => setLines([...lines, lineFromItem(i)])}>
                          Add
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {lines.length === 0 ? (
          <Empty>No lines yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th className="num">Qty / m²</th>
                  <th className="num">Unit price</th>
                  <th className="num">Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l, idx) => (
                  <tr key={idx}>
                    <td>
                      <input className="cell wide" value={l.description} onChange={(e) => setLine(idx, { description: e.target.value })} required />
                    </td>
                    <td className="num">
                      <input className="cell" inputMode="decimal" value={l.quantity} onChange={(e) => setLine(idx, { quantity: numVal(e.target.value) })} />
                    </td>
                    <td className="num">
                      <input className="cell" inputMode="decimal" value={l.unitPrice} onChange={(e) => setLine(idx, { unitPrice: numVal(e.target.value) })} />
                    </td>
                    <td className="num">{money(l.quantity * l.unitPrice, currency)}</td>
                    <td className="right">
                      <button type="button" className="btn small ghost danger" onClick={() => setLines(lines.filter((_, i) => i !== idx))}>
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} className="right">
                    <strong>Total</strong>
                  </td>
                  <td className="num">
                    <strong>{money(total, currency)}</strong>
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>
      <div className="actions end">
        <button type="button" className="btn" onClick={() => nav(-1)}>
          Cancel
        </button>
        <button className="btn primary" disabled={busy || lines.length === 0}>
          {existing ? 'Save invoice' : 'Create invoice'}
        </button>
      </div>
    </form>
  )
}
