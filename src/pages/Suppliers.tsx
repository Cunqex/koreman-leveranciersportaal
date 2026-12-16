import { useState, type FormEvent } from 'react'
import { IS_REMOTE, api, useData } from '../data/store'
import { Card, Field, Modal, PageHeader, useAction } from '../components/ui'
import { fmtDate } from '../lib/format'
import type { Supplier, User } from '../types'

function genPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const arr = new Uint32Array(12)
  crypto.getRandomValues(arr)
  return Array.from(arr, (n) => chars[n % chars.length]).join('')
}

export default function Suppliers() {
  const { db, me } = useData()
  const [editSupplier, setEditSupplier] = useState<Partial<Supplier> | null>(null)
  const [newUser, setNewUser] = useState<{ supplierId?: string; role: User['role'] } | null>(null)
  const [resetFor, setResetFor] = useState<User | null>(null)
  const { run } = useAction()
  const [all, setAll] = useState(false)
  const shown = db.suppliers.filter((s) => all || s.inPortal !== false)
  const hidden = db.suppliers.length - shown.length

  return (
    <>
      <PageHeader
        title="Suppliers & accounts"
        subtitle="Every supplier gets its own login and only sees its own orders."
        actions={
          <button className="btn primary" onClick={() => setEditSupplier({ currency: 'EUR', paymentTermsDays: 30 })}>
            + New supplier
          </button>
        }
      />
      {shown.map((s) => {
        const users = db.users.filter((u) => u.supplierId === s.id)
        return (
          <Card
            key={s.id}
            title={s.name}
            actions={
              <>
                <button className="btn small" onClick={() => setNewUser({ supplierId: s.id, role: 'supplier' })}>
                  + Login for {s.name}
                </button>
                <button className="btn small ghost" onClick={() => setEditSupplier({ ...s })}>
                  Edit
                </button>
              </>
            }
          >
            <p className="muted small pad">
              {[s.contactName, s.email, s.phone, s.country].filter(Boolean).join(' · ') || 'No contact details'} · {s.currency} · {s.paymentTermsDays} days payment terms
            </p>
            <UserTable users={users} onReset={setResetFor} />
          </Card>
        )
      })}
      {(hidden > 0 || all) && (
        <p className="pad">
          <button className="btn small ghost" onClick={() => setAll(!all)}>
            {all ? 'Show only suppliers with orders or logins' : `Show all suppliers from the stock system (${hidden} more)`}
          </button>
        </p>
      )}
      <Card
        title="Koreman admins"
        actions={
          !IS_REMOTE && (
            <button className="btn small" onClick={() => setNewUser({ role: 'admin' })}>
              + Admin account
            </button>
          )
        }
      >
        {IS_REMOTE && <p className="muted pad">Koreman staff log in with their stock-system e-mail address and password. Add or remove them in Supabase (Authentication → Users).</p>}
        <UserTable users={db.users.filter((u) => u.role === 'admin')} onReset={setResetFor} meId={me?.id} readOnly={IS_REMOTE} />
      </Card>

      {editSupplier && <SupplierModal value={editSupplier} onClose={() => setEditSupplier(null)} />}
      {newUser && <UserModal preset={newUser} onClose={() => setNewUser(null)} />}
      {resetFor && (
        <ResetModal
          user={resetFor}
          onClose={() => setResetFor(null)}
          onSave={async (pw) => {
            const ok = await run(() => api.updateUser(resetFor.id, { password: pw }), 'Password changed')
            if (ok !== undefined) setResetFor(null)
          }}
        />
      )}
    </>
  )
}

function UserTable({ users, onReset, meId, readOnly }: { users: User[]; onReset: (u: User) => void; meId?: string; readOnly?: boolean }) {
  const { run } = useAction()
  if (!users.length) return <p className="muted pad">No login yet.</p>
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Username</th>
          <th>Created</th>
          <th>Status</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {users.map((u) => (
          <tr key={u.id}>
            <td>{u.name}</td>
            <td>
              <code>{u.username}</code>
            </td>
            <td>{fmtDate(u.createdAt)}</td>
            <td>{u.active ? <span className="badge sh-arrived">Active</span> : <span className="badge st-cancelled">Blocked</span>}</td>
            <td className="right nowrap">
              {!readOnly && (<>
              <button className="btn small ghost" onClick={() => onReset(u)}>
                Set password
              </button>
              {u.id !== meId && (
                <button className="btn small ghost" onClick={() => run(() => api.updateUser(u.id, { active: !u.active }), u.active ? 'Login blocked' : 'Login active')}>
                  {u.active ? 'Block' : 'Unblock'}
                </button>
              )}
              </>)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function SupplierModal({ value, onClose }: { value: Partial<Supplier>; onClose: () => void }) {
  const [v, setV] = useState(value)
  const { busy, run } = useAction()
  const set = (k: keyof Supplier, x: string | number | undefined) => setV({ ...v, [k]: x })
  async function submit(e: FormEvent) {
    e.preventDefault()
    const ok = await run(() => api.saveSupplier(v as Supplier), 'Supplier saved')
    if (ok) onClose()
  }
  return (
    <Modal title={value.id ? `Edit ${value.name}` : 'New supplier'} onClose={onClose}>
      <form onSubmit={submit} className="grid2">
        <Field label="Company name *">
          <input value={v.name ?? ''} onChange={(e) => set('name', e.target.value)} required autoFocus />
        </Field>
        <Field label="Contact person">
          <input value={v.contactName ?? ''} onChange={(e) => set('contactName', e.target.value || undefined)} />
        </Field>
        <Field label="Email">
          <input type="email" value={v.email ?? ''} onChange={(e) => set('email', e.target.value || undefined)} />
        </Field>
        <Field label="Phone / WhatsApp">
          <input value={v.phone ?? ''} onChange={(e) => set('phone', e.target.value || undefined)} />
        </Field>
        <Field label="Country">
          <input value={v.country ?? ''} onChange={(e) => set('country', e.target.value || undefined)} />
        </Field>
        <Field label="Currency">
          <select value={v.currency ?? 'EUR'} onChange={(e) => set('currency', e.target.value)}>
            {['EUR', 'USD', 'GBP', 'INR'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Payment terms (days)">
          <input inputMode="numeric" value={v.paymentTermsDays ?? 30} onChange={(e) => set('paymentTermsDays', Number(e.target.value) || 0)} />
        </Field>
        <Field label="Address (for packing list / invoice)" wide>
          <textarea rows={3} value={v.address ?? ''} onChange={(e) => set('address', e.target.value || undefined)} />
        </Field>
        <div className="actions end wide">
          <button type="button" className="btn" onClick={onClose}>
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

function UserModal({ preset, onClose }: { preset: { supplierId?: string; role: User['role'] }; onClose: () => void }) {
  const { db } = useData()
  const { busy, run } = useAction()
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState(genPassword())
  const [created, setCreated] = useState(false)
  const supplier = db.suppliers.find((s) => s.id === preset.supplierId)
  async function submit(e: FormEvent) {
    e.preventDefault()
    const ok = await run(() => api.createUser({ username, name, role: preset.role, supplierId: preset.supplierId, password }), 'Account created')
    if (ok) setCreated(true)
  }
  if (created)
    return (
      <Modal title="Account created" onClose={onClose}>
        <p>Send these login details to {name || username}:</p>
        <pre className="credentials">
          {`Website: ${window.location.origin}${window.location.pathname}\nUsername: ${username.toLowerCase()}\nPassword: ${password}`}
        </pre>
        <div className="actions end">
          <button className="btn primary" onClick={onClose}>
            Done
          </button>
        </div>
      </Modal>
    )
  return (
    <Modal title={preset.role === 'admin' ? 'New admin account' : `New login for ${supplier?.name}`} onClose={onClose}>
      <form onSubmit={submit} className="grid2">
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jay" autoFocus />
        </Field>
        <Field label="Username *">
          <input value={username} onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))} required />
        </Field>
        <Field label="Password *" hint="At least 8 characters" wide>
          <div className="row">
            <input value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            <button type="button" className="btn" onClick={() => setPassword(genPassword())}>
              Generate
            </button>
          </div>
        </Field>
        <div className="actions end wide">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy}>
            Create account
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ResetModal({ user, onClose, onSave }: { user: User; onClose: () => void; onSave: (pw: string) => void }) {
  const [pw, setPw] = useState(genPassword())
  return (
    <Modal title={`New password for ${user.username}`} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          onSave(pw)
        }}
      >
        <Field label="New password" hint="Copy it before saving and send it to the user">
          <div className="row">
            <input value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} required />
            <button type="button" className="btn" onClick={() => setPw(genPassword())}>
              Generate
            </button>
          </div>
        </Field>
        <div className="actions end">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary">Save password</button>
        </div>
      </form>
    </Modal>
  )
}
