import { useRef, useState, type FormEvent } from 'react'
import type { ItemStatus } from '../types'
import { api, useData } from '../data/store'
import { ADMIN_SETTABLE, STATUS_HINT, STATUS_LABEL, SUPPLIER_SETTABLE, today } from '../lib/format'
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
  const [files, setFiles] = useState<File[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const { busy, run } = useAction()

  async function submit(e: FormEvent) {
    e.preventDefault()
    const ok = await run(
      async () => {
        await api.setItemStatus(ids, status, { date, expectedReadyDate: expected || undefined, note: note.trim() || undefined })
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
        <Field label="Note (optional)" hint="Visible to Koreman, e.g. reason for delay">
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
