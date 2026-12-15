import { useRef } from 'react'
import { api, useData } from '../data/store'
import { Card, PageHeader, useAction } from '../components/ui'

export default function DataPage() {
  const { db } = useData()
  const { run } = useAction()
  const fileRef = useRef<HTMLInputElement>(null)
  const hasDemo = db.orders.some((o) => o.id.startsWith('o_demo'))

  function download() {
    const blob = new Blob([api.exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `koreman-portal-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <>
      <PageHeader title="Data & backup" subtitle="The portal currently runs on a local database in this browser." />
      <div className="alert warn">
        <strong>Local test mode.</strong> All data is saved in this browser only (localStorage). Updates made by a supplier on
        their own computer are not visible here until the portal is connected to Supabase. Use export/import to move data
        between browsers in the meantime.
      </div>
      <Card title="Backup">
        <div className="actions pad">
          <button className="btn primary" onClick={download}>Download backup (.json)</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>Import backup…</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              if (!confirm('Replace ALL data in this browser with this backup?')) return
              await run(async () => api.importJson(await f.text()), 'Backup imported')
              e.target.value = ''
            }}
          />
        </div>
        <p className="muted small pad">
          {db.suppliers.length} supplier(s) · {db.users.length} account(s) · {db.orders.length} order(s) · {db.items.length} item(s) ·{' '}
          {db.shipments.length} shipment(s) · {db.invoices.length} invoice(s)
        </p>
      </Card>
      <Card title="Demo data">
        <div className="actions pad">
          {hasDemo && (
            <button className="btn" onClick={() => confirm('Remove the demo orders, shipment and invoice?') && run(() => api.removeDemoData(), 'Demo data removed')}>
              Remove demo data
            </button>
          )}
          <button className="btn danger ghost" onClick={() => confirm('Delete EVERYTHING and start again with demo data and the default accounts?') && run(() => api.resetEverything(), 'Portal reset')}>
            Reset portal
          </button>
        </div>
      </Card>
    </>
  )
}
