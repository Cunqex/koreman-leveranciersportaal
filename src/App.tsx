import { HashRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useState, type FormEvent, type ReactNode } from 'react'
import { IS_REMOTE, api, useData } from './data/store'
import { LangSwitch, Toasts } from './components/ui'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Items from './pages/Items'
import ItemDetail from './pages/ItemDetail'
import Orders from './pages/Orders'
import OrderNew from './pages/OrderNew'
import OrderDetail from './pages/OrderDetail'
import Shipments from './pages/Shipments'
import ShipmentNew from './pages/ShipmentNew'
import ShipmentDetail from './pages/ShipmentDetail'
import PackingList from './pages/PackingList'
import Invoices from './pages/Invoices'
import InvoiceEdit from './pages/InvoiceEdit'
import InvoiceDetail from './pages/InvoiceDetail'
import InvoicePrint from './pages/InvoicePrint'
import Suppliers from './pages/Suppliers'
import Account from './pages/Account'
import DataPage from './pages/DataPage'

export default function App() {
  const { me } = useData()
  return (
    <HashRouter>
      <Toasts />
      {!me ? (
        <Routes>
          <Route path="*" element={<Login />} />
        </Routes>
      ) : (
        <Routes>
          {/* print views without the app chrome */}
          <Route path="/shipments/:id/packing-list" element={<PackingList />} />
          <Route path="/invoices/:id/print" element={<InvoicePrint />} />
          <Route
            path="*"
            element={
              <Shell>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/items" element={<Items />} />
                  <Route path="/items/:id" element={<ItemDetail />} />
                  <Route path="/orders" element={<Orders />} />
                  <Route path="/orders/new" element={<OrderNew />} />
                  <Route path="/orders/:id" element={<OrderDetail />} />
                  <Route path="/shipments" element={<Shipments />} />
                  <Route path="/shipments/new" element={<ShipmentNew />} />
                  <Route path="/shipments/:id" element={<ShipmentDetail />} />
                  <Route path="/invoices" element={<Invoices />} />
                  <Route path="/invoices/new" element={<InvoiceEdit />} />
                  <Route path="/invoices/:id" element={<InvoiceDetail />} />
                  <Route path="/invoices/:id/edit" element={<InvoiceEdit />} />
                  <Route path="/account" element={<Account />} />
                  {me.role === 'admin' && <Route path="/suppliers" element={<Suppliers />} />}
                  {me.role === 'admin' && !IS_REMOTE && <Route path="/data" element={<DataPage />} />}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Shell>
            }
          />
        </Routes>
      )}
    </HashRouter>
  )
}

function Shell({ children }: { children: ReactNode }) {
  const { me, supplierName } = useData()
  const nav = useNavigate()
  const loc = useLocation()
  const [q, setQ] = useState('')
  const parts = loc.pathname.split('/').filter(Boolean)
  const showBack = parts.length >= 2
  const parent = '/' + parts.slice(0, parts.length - 1).join('/')
  const BACK_LABEL: Record<string, string> = { items: admin_label(me?.role), orders: 'Orders', shipments: 'Shipments', invoices: 'Invoices' }
  function goBack() {
    // go back in history when we came from inside the portal (keeps filters), otherwise to the parent list
    if ((window.history.state?.idx ?? 0) > 0) nav(-1)
    else nav(parent)
  }
  const [open, setOpen] = useState(false)
  if (!me) return null
  const admin = me.role === 'admin'
  const links: [string, string][] = [
    ['/', 'Dashboard'],
    ['/items', admin ? 'Rug tracker' : 'My items'],
    ['/orders', 'Orders'],
    ['/shipments', 'Shipments'],
    ['/invoices', admin ? 'Invoices & payments' : 'Invoices & payments'],
    ...(admin ? ([['/suppliers', 'Suppliers & accounts'], ...(IS_REMOTE ? [] : [['/data', 'Data & backup']])] as [string, string][]) : []),
    ['/account', 'My account'],
  ]
  function search(e: FormEvent) {
    e.preventDefault()
    nav(`/items?q=${encodeURIComponent(q.trim())}`)
    setOpen(false)
  }
  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">K</div>
          <div>
            <div className="brand-name">Koreman</div>
            <div className="brand-sub">Supplier Portal</div>
          </div>
        </div>
        <nav>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-lang">
          <LangSwitch />
        </div>
        <div className="sidebar-foot">
          <div className="who">
            <strong>{me.name}</strong>
            <span>{admin ? 'Koreman admin' : supplierName(me.supplierId)}</span>
          </div>
          <button className="btn ghost small" onClick={() => api.logout()}>
            Log out
          </button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="btn ghost menu-btn" onClick={() => setOpen(!open)} aria-label="Menu">
            ☰
          </button>
          {showBack && (
            <button className="btn back-btn" onClick={goBack}>
              {(window.history.state?.idx ?? 0) > 0 ? '← Back' : `← ${BACK_LABEL[parts[0]] ?? 'Back'}`}
            </button>
          )}
          <form onSubmit={search} className="search">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search rug, order no., design, customer reference…"
              aria-label="Search"
            />
          </form>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  )
}

function admin_label(role?: string) {
  return role === 'admin' ? 'Rug tracker' : 'My items'
}
