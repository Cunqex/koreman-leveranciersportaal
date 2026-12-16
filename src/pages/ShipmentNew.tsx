import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, suggestShipmentReference, useData } from '../data/store'
import { Card, Empty, Field, PageHeader, useAction } from '../components/ui'
import { ItemsTable } from '../components/ItemsTable'
import { METHOD_LABEL } from '../lib/format'
import type { Shipment, ShipmentMethod } from '../types'

export function ShipmentFields({ value, onChange }: { value: Partial<Shipment>; onChange: (v: Partial<Shipment>) => void }) {
  const set = <K extends keyof Shipment>(k: K, v: Shipment[K] | undefined) => onChange({ ...value, [k]: v })
  return (
    <div className="grid4">
      <Field label="Shipment reference *">
        <input value={value.reference ?? ''} onChange={(e) => set('reference', e.target.value)} required />
      </Field>
      <Field label="Method">
        <select value={value.method ?? 'sea'} onChange={(e) => set('method', e.target.value as ShipmentMethod)}>
          {Object.entries(METHOD_LABEL).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Carrier / forwarder">
        <input value={value.carrier ?? ''} onChange={(e) => set('carrier', e.target.value || undefined)} />
      </Field>
      <Field label="Tracking / AWB / B/L no.">
        <input value={value.trackingNumber ?? ''} onChange={(e) => set('trackingNumber', e.target.value || undefined)} />
      </Field>
      <Field label="Departure date">
        <input type="date" value={value.departureDate ?? ''} onChange={(e) => set('departureDate', e.target.value || undefined)} />
      </Field>
      <Field label="Expected arrival (ETA)">
        <input type="date" value={value.etaDate ?? ''} onChange={(e) => set('etaDate', e.target.value || undefined)} />
      </Field>
      <Field label="Notes" wide>
        <input value={value.notes ?? ''} onChange={(e) => set('notes', e.target.value || undefined)} />
      </Field>
    </div>
  )
}

export default function ShipmentNew() {
  const { me, db } = useData()
  const nav = useNavigate()
  const { busy, run } = useAction()
  const [supplierId, setSupplierId] = useState(me?.role === 'supplier' ? me.supplierId ?? '' : db.suppliers[0]?.id ?? '')
  const [data, setData] = useState<Partial<Shipment>>({ reference: supplierId ? suggestShipmentReference(supplierId) : '', method: 'sea' })
  const candidates = db.items.filter((i) => i.supplierId === supplierId && !i.shipmentId && i.approval !== 'pending' && !['cancelled', 'delivered', 'shipped'].includes(i.status))
  const [selected, setSelected] = useState<Set<string>>(new Set(candidates.filter((i) => i.status === 'ready').map((i) => i.id)))
  if (!me) return null
  if (!supplierId) return <Empty>No supplier available.</Empty>

  async function submit(e: FormEvent) {
    e.preventDefault()
    const s = await run(
      () => api.createShipment({ ...(data as Shipment), supplierId, method: data.method ?? 'sea', reference: data.reference ?? '' }, [...selected]),
      'Shipment created',
    )
    if (s) nav(`/shipments/${s.id}`)
  }

  const sorted = [...candidates].sort((a, b) => (a.status === 'ready' ? 0 : 1) - (b.status === 'ready' ? 0 : 1))
  const notReady = [...selected].filter((id) => db.items.find((i) => i.id === id)?.status !== 'ready').length

  return (
    <form onSubmit={submit}>
      <PageHeader title="New shipment" subtitle="Group the rugs and samples that travel together." />
      <Card title="Shipment">
        {me.role === 'admin' && (
          <div className="grid4">
            <Field label="Supplier">
              <select
                value={supplierId}
                onChange={(e) => {
                  setSupplierId(e.target.value)
                  setData({ ...data, reference: suggestShipmentReference(e.target.value) })
                  setSelected(new Set())
                }}
              >
                {db.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        <ShipmentFields value={data} onChange={setData} />
      </Card>
      <Card title="What is in this shipment?" actions={<span className="muted">{selected.size} selected</span>}>
        {sorted.length > 0 && <p className="muted small pad">Click the rugs and samples that go in this shipment. Check the colour and size: the photo can be the same for different colours.</p>}
        {sorted.length === 0 ? (
          <Empty>No open items to ship. You can still create the shipment and add items later.</Empty>
        ) : (
          <ItemsTable
            items={sorted}
            selected={selected}
            onToggle={(id) =>
              setSelected((s) => {
                const n = new Set(s)
                if (n.has(id)) n.delete(id)
                else n.add(id)
                return n
              })
            }
            onToggleAll={(ids, on) => setSelected(on ? new Set(ids) : new Set())}
          />
        )}
        {notReady > 0 && <p className="muted small pad">{notReady} selected item(s) are not marked ready yet; they will be set to “Ready”.</p>}
      </Card>
      <div className="actions end">
        <button className="btn primary" disabled={busy}>
          Create shipment
        </button>
      </div>
    </form>
  )
}
