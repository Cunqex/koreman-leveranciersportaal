import { useState, type FormEvent } from 'react'
import { IS_REMOTE, api } from '../data/store'
import { LangSwitch } from '../components/ui'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.login(username, password)
      window.location.hash = '#/'
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <form className="login card" onSubmit={submit}>
        <div className="brand center">
          <div className="brand-mark">K</div>
          <div>
            <div className="brand-name">Koreman Exclusive Carpets</div>
            <div className="brand-sub">Supplier Portal</div>
          </div>
        </div>
        <LangSwitch />
        <p className="muted">Log in to update order status, shipments and invoices.</p>
        <label className="field">
          <span>{IS_REMOTE ? 'Username (Koreman: e-mail address)' : 'Username'}</span>
          <input autoFocus value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <div className="alert error">{error}</div>}
        <button className="btn primary block" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
        {!IS_REMOTE && (
          <p className="muted small">
            Local test version: data is stored in this browser only.
          </p>
        )}
      </form>
    </div>
  )
}
