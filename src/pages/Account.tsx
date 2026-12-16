import { useState, type FormEvent } from 'react'
import { IS_REMOTE, api, useData } from '../data/store'
import { Card, Field, PageHeader, useAction } from '../components/ui'

export default function Account() {
  const { me, supplierName } = useData()
  const { busy, run } = useAction()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  if (!me) return null
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (next !== again) {
      await run(() => Promise.reject(new Error('The new passwords do not match')))
      return
    }
    const ok = await run(() => api.changeOwnPassword(current, next), 'Password changed')
    if (ok !== undefined) {
      setCurrent('')
      setNext('')
      setAgain('')
    }
  }
  return (
    <>
      <PageHeader title="My account" subtitle={`${me.name} · ${me.role === 'admin' ? 'Koreman admin' : supplierName(me.supplierId)}`} />
      {IS_REMOTE && me.role === 'admin' ? (
        <Card title="Change password">
          <p className="pad muted">You log in with your stock-system account. Change your password there (or in Supabase).</p>
        </Card>
      ) : (
      <Card title="Change password">
        <form onSubmit={submit} className="grid2 narrow">
          <Field label="Current password" wide>
            <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
          </Field>
          <Field label="New password">
            <input type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} autoComplete="new-password" />
          </Field>
          <Field label="Repeat new password">
            <input type="password" value={again} onChange={(e) => setAgain(e.target.value)} required minLength={8} autoComplete="new-password" />
          </Field>
          <div className="actions wide">
            <button className="btn primary" disabled={busy}>Change password</button>
          </div>
        </form>
      </Card>
      )}
    </>
  )
}
