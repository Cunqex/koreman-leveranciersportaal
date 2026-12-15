import { useRef, useState } from 'react'
import type { Item } from '../types'
import { api, useData } from '../data/store'
import { compressImage } from '../lib/image'
import { fmtDateTime } from '../lib/format'
import { Empty, useAction } from './ui'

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
  const photos = item.photos ?? []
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
