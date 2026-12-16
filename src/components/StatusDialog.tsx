import { useRef, useState, type FormEvent } from 'react'
import type { ItemStatus } from '../types'
import { api, useData } from '../data/store'
import { ADMIN_SETTABLE, STATUS_HINT, STATUS_LABEL, SUPPLIER_SETTABLE, fmtDate, today } from '../lib/format'
import type { Item } from '../types'
import { Field, Modal, useAction } from './ui'
import { compressImage } from '../lib/image'

/** Dialog to change the status (and dates) of one or more items. */
export function StatusDialog({
  ids,
  initial,
  onClose,
}: {
  ids: string[]
  initial?: ItemStatus
  onClose: (changed: boolean) => void
}) {
  const { me, db } = useData()
  const options = me?.role === 'admin' ? ADMIN_SETTABLE : SUPPLIER_SETTABLE
  const first = db.items.find((i) => i.id === ids[0])
  const [status, setStatus] = useState<ItemStatus>(initial ?? nextStatus(first?.status) ?? options[0])
  const [date, setDate] = useState(today())
  const [expected, setExpected] = useState(first?.expectedReadyDate ?? '')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const { busy, run } = useAction()

  async function submit(e: FormEvent) {
    e.preventDefault()
    const ok = await run(
      async () => {
        const fullNote = [moved ? `Date moved from ${fmtDate(first?.expectedReadyDate)} · reason: ${reason.trim()}` : '', note.trim()].filter(Boolean).join(' · ')
        await api.setItemStatus(ids, status, { date, expectedReadyDate: needsExpected ? expected || undefined : undefined, note: fullNote || undefined })
        if (files.length) {
          const urls = await Promise.all(files.map((f) => compressImage(f)))
          for (const id of ids) await api.addPhotos(id, urls)
        }
      },
      `${ids.length} item${ids.length > 1 ? 's' : ''} updated`,
    )
    if (ok !== undefined) onClose(true)
  }

  const needsExpected = status === 'confirmed' || status === 'in_production' || status === 'on_hold'
  // a supplier who moves a date that was already given has to say why
  const moved = needsExpected && me?.role === 'supplier' && !!expected && ids.some((id) => { const d = db.items.find((i) => i.id === id)?.expectedReadyDate; return !!d && d !== expected })

  return (
    <Modal title={ids.length > 1 ? `Update ${ids.length} items` : 'Update status'} onClose={() => onClose(false)}>
      <form onSubmit={submit} className="stack">
        <div className="status-picker">
          {options.map((s) => (
            <button type="button" key={s} className={`pick st-${s} ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>
              <strong>{STATUS_LABEL[s]}</strong>
              <small>{STATUS_HINT[s]}</small>
            </button>
          ))}
        </div>
        <div className="grid2">
          <Field label={dateLabel(status)}>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          {needsExpected && (
            <Field label="Expected ready date" hint="When will it be finished?">
              <input type="date" value={expected} onChange={(e) => setExpected(e.target.value)} required={status === 'in_production'} />
            </Field>
          )}
        </div>
        {moved && (
          <Field label="Reason for the new date *" hint={`The date was ${fmtDate(first?.expectedReadyDate)}. Koreman needs to know why it changes.`}>
            <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} required />
          </Field>
        )}
        <Field label="Note (optional)" hint="Visible to Koreman">
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <Field label="Photos (optional)" hint={ids.length > 1 ? 'Added to every selected item' : 'E.g. the rug on the loom or finished'}>
          <div className="row file-row">
            <button type="button" className="btn small" onClick={() => fileRef.current?.click()}>
              Choose photos
            </button>
            <span className="muted small">{files.length ? files.map((f) => f.name).join(', ') : 'No photo selected'}</span>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => setFiles([...(e.target.files ?? [])])} />
          </div>
        </Field>
        <div className="actions end">
          <button type="button" className="btn" onClick={() => onClose(false)}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy}>
            Save
          </button>
        </div>
      </form>
    </Modal>
  )
}

function dateLabel(s: ItemStatus) {
  switch (s) {
    case 'confirmed':
      return 'Confirmed on'
    case 'in_production':
      return 'Production started on'
    case 'ready':
      return 'Ready on'
    case 'delivered':
      return 'Delivered on'
    default:
      return 'Date'
  }
}

function nextStatus(s?: ItemStatus): ItemStatus | undefined {
  if (s === 'new') return 'confirmed'
  if (s === 'confirmed') return 'in_production'
  if (s === 'in_production') return 'ready'
  return undefined
}

/** Dialog to set or move the expected ready date. A supplier who moves an existing date has to give the reason. */
export function DateDialog({ item, onClose }: { item: Item; onClose: () => void }) {
  const { me } = useData()
  const [date, setDate] = useState(item.expectedReadyDate ?? '')
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  const moved = !!item.expectedReadyDate && date !== item.expectedReadyDate
  const needReason = moved && me?.role === 'supplier'
  return (
    <Modal title="Expected ready date" onClose={onClose}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const note = moved ? `Date moved from ${fmtDate(item.expectedReadyDate)}${reason.trim() ? ' · reason: ' + reason.trim() : ''}` : undefined
          const ok = await run(() => api.setExpectedReady([item.id], date, note), 'Expected date saved')
          if (ok !== undefined) onClose()
        }}
      >
        <Field label="Expected ready date" hint={item.expectedReadyDate ? `Now: ${fmtDate(item.expectedReadyDate)}` : 'When will it be finished?'}>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        {moved && (
          <Field label={needReason ? 'Reason for the new date *' : 'Reason for the new date'} hint="Koreman needs to know why the date changes, e.g. yarn delayed, dyeing redone.">
            <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} required={needReason} />
          </Field>
        )}
        <div className="actions end">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy || !date || (!moved && !!item.expectedReadyDate)}>
            Save
          </button>
        </div>
      </form>
    </Modal>
  )
}
