import { useRef, useState } from 'react'
import type { Item } from '../types'
import { api, useData } from '../data/store'
import { compressImage } from '../lib/image'
import { fmtDateTime } from '../lib/format'
import { CadBadge, Empty, useAction } from './ui'

/** Button that opens the file picker / camera and adds photos to an item. */
export function PhotoUpload({ item, label = '+ Add photos', className = 'btn small' }: { item: Item; label?: string; className?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const { busy, run } = useAction()
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? 'Uploading…' : label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={async (e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          if (!files.length) return
          await run(async () => {
            const urls = await Promise.all(files.map((f) => compressImage(f)))
            await api.addPhotos(item.id, urls)
          }, `${files.length} photo(s) added`)
        }}
      />
    </>
  )
}

export function PhotoGallery({ item }: { item: Item }) {
  const { me, userName } = useData()
  const { run } = useAction()
  const [open, setOpen] = useState<number | null>(null)
  const photos = (item.photos ?? []).filter((p) => p.kind !== 'cad')
  if (!photos.length) return <Empty>No photos yet. Upload a photo of the rug in production or when it is finished.</Empty>
  const current = open !== null ? photos[open] : null
  return (
    <>
      <div className="gallery">
        {photos.map((p, i) => (
          <button key={p.id} type="button" className="gallery-item" onClick={() => setOpen(i)}>
            <img src={p.url} alt="" loading="lazy" />
            <span className="gallery-meta">
              {userName(p.by)} · {fmtDateTime(p.at)}
            </span>
          </button>
        ))}
      </div>
      {current && (
        <div className="lightbox" onClick={() => setOpen(null)}>
          <img src={current.url} alt="" onClick={(e) => e.stopPropagation()} />
          <div className="lightbox-bar" onClick={(e) => e.stopPropagation()}>
            <span>
              {open! + 1} / {photos.length} · {userName(current.by)}, {fmtDateTime(current.at)}
            </span>
            <span className="spacer" />
            {photos.length > 1 && (
              <>
                <button className="btn small" onClick={() => setOpen((open! - 1 + photos.length) % photos.length)}>
                  ‹ Prev
                </button>
                <button className="btn small" onClick={() => setOpen((open! + 1) % photos.length)}>
                  Next ›
                </button>
              </>
            )}
            <a className="btn small" href={current.url} download={`${item.design || 'photo'}-${open! + 1}.jpg`}>
              Download
            </a>
            {(me?.role === 'admin' || current.by === me?.id) && (
              <button
                className="btn small danger"
                onClick={async () => {
                  if (!confirm('Remove this photo?')) return
                  await run(() => api.removePhoto(item.id, current.id), 'Photo removed')
                  setOpen(null)
                }}
              >
                Remove
              </button>
            )}
            <button className="btn small" onClick={() => setOpen(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  )
}

/** Button to upload a CAD (design drawing) for an item. Koreman approves or rejects it. */
export function CadUpload({ item, label = '+ Upload CAD' }: { item: Item; label?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const { busy, run } = useAction()
  return (
    <>
      <button type="button" className="btn small primary" disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? 'Uploading…' : label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={async (e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          if (!files.length) return
          await run(async () => {
            const urls = await Promise.all(files.map((f) => compressImage(f, 2200, 0.88)))
            await api.addCad(item.id, urls)
          }, 'CAD uploaded')
        }}
      />
    </>
  )
}

/** The CADs of an item with their approval state; Koreman can approve or reject each one. */
export function CadList({ item }: { item: Item }) {
  const { me, userName } = useData()
  const { busy, run } = useAction()
  const cads = (item.photos ?? []).filter((p) => p.kind === 'cad')
  const admin = me?.role === 'admin'
  if (!cads.length)
    return (
      <Empty>
        {item.cad === 'notNeeded'
          ? 'No CAD needed for this item.'
          : admin
            ? 'No CAD uploaded yet.'
            : 'No CAD yet. Upload the CAD (as a picture: JPG or PNG) so Koreman can approve it.'}
      </Empty>
    )
  return (
    <div className="cad-list">
      {[...cads].reverse().map((p) => (
        <div key={p.id} className="cad-row">
          <a href={p.url} target="_blank" rel="noreferrer" className="cad-thumb" title="Open full size">
            <img src={p.url} alt="CAD" loading="lazy" />
          </a>
          <div className="cad-info">
            <div>
              <CadBadge state={p.cadStatus ?? 'pending'} />
            </div>
            <div className="muted small">
              {userName(p.by)} · {fmtDateTime(p.at)}
            </div>
            {p.caption && <div className="small">{p.caption}</div>}
            {p.cadNote && (
              <div className="small">
                <strong>Koreman:</strong> {p.cadNote}
              </div>
            )}
            <div className="cad-actions">
              {admin && p.cadStatus !== 'approved' && (
                <button className="btn small primary" disabled={busy} onClick={() => run(() => api.reviewCad(item.id, p.id, true), 'CAD approved')}>
                  Approve CAD
                </button>
              )}
              {admin && p.cadStatus !== 'rejected' && (
                <button
                  className="btn small"
                  disabled={busy}
                  onClick={() => {
                    const note = prompt('What has to change? (visible to the supplier)')
                    if (note === null) return
                    run(() => api.reviewCad(item.id, p.id, false, note || undefined), 'CAD rejected')
                  }}
                >
                  Reject
                </button>
              )}
              {(admin || (p.by === me?.id && p.cadStatus !== 'approved')) && (
                <button
                  className="btn small ghost danger"
                  disabled={busy}
                  onClick={() => {
                    if (confirm('Remove this CAD?')) run(() => api.removePhoto(item.id, p.id), 'CAD removed')
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
