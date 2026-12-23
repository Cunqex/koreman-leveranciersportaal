/*
 * Remote data store: the shared Supabase database of the Koreman stock system.
 *
 * - Suppliers log in with a portal username (database function lp_login) and get a session token.
 * - Koreman staff log in with their stock-system e-mail and password (Supabase Auth).
 * - Everything goes through the database function lp_api(token, action, args), which checks access
 *   and returns everything the user may see. Purchase orders sent from the stock system appear as orders;
 *   status updates are written back to those purchase orders.
 * - Photos are stored in Supabase Storage through the edge function 'leveranciersportaal'.
 */
import { useSyncExternalStore } from 'react'
import type { Database, Invoice, Item, ItemStatus, Order, Payment, Shipment, ShipmentStatus, Supplier, User } from '../types'
import type { Scoped } from './local'
import { SUPABASE } from '../config'

const SESSION_KEY = 'koreman-portal-remote'
const FN = `${SUPABASE.url}/functions/v1/leveranciersportaal`

type Sess =
  | { kind: 'supplier'; token: string; userId: string }
  | { kind: 'admin'; access: string; refresh: string; expiresAt: number; userId: string }

const EMPTY: Database = { version: 1, users: [], suppliers: [], orders: [], items: [], shipments: [], invoices: [], events: [] }

let sess: Sess | null = null
let db: Database = EMPTY
const listeners = new Set<() => void>()
let version = 0
let cached: Scoped | null = null
let cachedVersion = -1

function emit() {
  version++
  listeners.forEach((l) => l())
}

function saveSession(s: Sess | null) {
  sess = s
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  else localStorage.removeItem(SESSION_KEY)
}

// ---------------------------------------------------------------- http

function cleanError(msg: string) {
  return msg.replace(/^LP(_SESSIE)?: /, '')
}

async function freshAdminToken(): Promise<string | null> {
  if (!sess || sess.kind !== 'admin') return null
  if (Date.now() < sess.expiresAt - 60_000) return sess.access
  const r = await fetch(`${SUPABASE.url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: SUPABASE.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: sess.refresh }),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.access_token) {
    logoutLocal()
    throw new Error('Your session has expired. Please log in again.')
  }
  saveSession({ ...sess, access: j.access_token, refresh: j.refresh_token, expiresAt: (j.expires_at ?? 0) * 1000 || Date.now() + 3_600_000 })
  return j.access_token
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const headers: Record<string, string> = { apikey: SUPABASE.anonKey, 'Content-Type': 'application/json' }
  const jwt = await freshAdminToken()
  if (jwt) headers.Authorization = `Bearer ${jwt}`
  let r: Response
  try {
    r = await fetch(`${SUPABASE.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify(args) })
  } catch {
    throw new Error('No connection to the server. Check your internet connection and try again.')
  }
  const j = await r.json().catch(() => null)
  if (!r.ok) {
    const msg = String(j?.message ?? `Server error (${r.status})`)
    if (msg.startsWith('LP_SESSIE')) logoutLocal()
    throw new Error(cleanError(msg))
  }
  return j as T
}

function token(): string | null {
  return sess?.kind === 'supplier' ? sess.token : null
}

/** Photo paths come as "pad:<storage path>"; turn them into URLs of the photo function. */
function photoUrl(pad: string): string {
  const cred = sess?.kind === 'supplier' ? `t=${encodeURIComponent(sess.token)}` : sess?.kind === 'admin' ? `jwt=${encodeURIComponent(sess.access)}` : ''
  return `${FN}?pad=${encodeURIComponent(pad)}&${cred}`
}

function setDb(next: Database) {
  for (const it of next.items) {
    // some stock-system articles have their size in millimetres
    if ((it.widthCm ?? 0) > 1000 || (it.lengthCm ?? 0) > 1000) {
      if (it.widthCm) it.widthCm = Math.round(it.widthCm / 10)
      if (it.lengthCm) it.lengthCm = Math.round(it.lengthCm / 10)
    }
    if (it.photos) it.photos = it.photos.map((p) => (p.url.startsWith('pad:') ? { ...p, url: photoUrl(p.url.slice(4)) } : p))
  }
  db = next
  emit()
}

async function call(action: string, args: Record<string, unknown> = {}, fn = 'lp_api'): Promise<{ id?: string; pad?: string } | null> {
  const res = await rpc<{ db: Database; result: { id?: string; pad?: string } | null }>(fn, { p_token: token(), p_actie: action, p: args })
  setDb(res.db)
  return res.result
}

// ---------------------------------------------------------------- init & reads

export async function initStore(): Promise<void> {
  try {
    sess = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
  } catch {
    sess = null
  }
  if (sess) {
    try {
      await call('laden')
    } catch {
      /* expired session: show the login screen */
    }
  }
  // keep the screens up to date (updates by Koreman or the supplier on another computer)
  setInterval(() => {
    if (sess && document.visibilityState === 'visible') call('laden').catch(() => {})
  }, 60_000)
  document.addEventListener('visibilitychange', () => {
    if (sess && document.visibilityState === 'visible') call('laden').catch(() => {})
  })
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function getScoped(): Scoped {
  if (cachedVersion !== version || !cached) {
    const me = sess ? db.users.find((u) => u.id === sess!.userId) ?? null : null
    const full = db
    cached = {
      me,
      db: full,
      supplierName: (id) => full.suppliers.find((s) => s.id === id)?.name ?? '—',
      userName: (id) => (id === 'koreman' ? 'Koreman' : full.users.find((u) => u.id === id)?.name ?? '—'),
    }
    cachedVersion = version
  }
  return cached
}

export function useData(): Scoped {
  return useSyncExternalStore(subscribe, getScoped)
}

export function suggestOrderNumber(): string {
  return '' // purchase order numbers come from the stock system
}

export function suggestShipmentReference(supplierId: string): string {
  const year = new Date().getFullYear()
  const count = db.shipments.filter((s) => s.supplierId === supplierId && s.createdAt.startsWith(String(year))).length
  return `SHIP-${year}-${String(count + 1).padStart(2, '0')}`
}

function logoutLocal() {
  saveSession(null)
  db = EMPTY
  emit()
}

// ---------------------------------------------------------------- photos

async function uploadPhoto(itemId: string, dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob()
  const headers: Record<string, string> = { 'Content-Type': blob.type || 'image/jpeg', apikey: SUPABASE.anonKey }
  const t = token()
  if (t) headers['x-lp-token'] = t
  else headers.Authorization = `Bearer ${await freshAdminToken()}`
  let r: Response
  try {
    r = await fetch(`${FN}?regel=${encodeURIComponent(itemId)}`, { method: 'POST', headers, body: blob })
  } catch {
    throw new Error('Photo upload failed: no connection to the server.')
  }
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.pad) throw new Error(j.fout ? `Photo upload failed: ${j.fout}` : `Photo upload failed (${r.status})`)
  return j.pad
}

// ---------------------------------------------------------------- api (same shape as local.ts)

const byId = <T extends { id: string }>(list: T[], id?: string | null) => list.find((x) => x.id === id)

export const api = {
  async login(username: string, password: string): Promise<User> {
    const name = username.trim()
    if (name.includes('@')) {
      // Koreman staff: stock-system login
      const r = await fetch(`${SUPABASE.url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: SUPABASE.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: name, password }),
      }).catch(() => null)
      if (!r) throw new Error('No connection to the server. Check your internet connection and try again.')
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.access_token) throw new Error('Unknown e-mail address or password')
      saveSession({
        kind: 'admin',
        access: j.access_token,
        refresh: j.refresh_token,
        expiresAt: (j.expires_at ?? 0) * 1000 || Date.now() + 3_600_000,
        userId: 'k' + j.user.id,
      })
    } else {
      const res = await rpc<{ token?: string; userId?: string; fout?: string }>('lp_login', { p_gebruiker: name, p_wachtwoord: password })
      if (!res.token || !res.userId) throw new Error(res.fout || 'Unknown username or password')
      saveSession({ kind: 'supplier', token: res.token, userId: res.userId })
    }
    try {
      await call('laden')
    } catch (e) {
      logoutLocal()
      throw e
    }
    const me = getScoped().me
    if (!me) {
      logoutLocal()
      throw new Error('This account has no access to the portal')
    }
    return me
  },

  logout() {
    const t = token()
    if (t) rpc('lp_logout', { p_token: t }).catch(() => {})
    if (sess?.kind === 'admin') {
      fetch(`${SUPABASE.url}/auth/v1/logout`, { method: 'POST', headers: { apikey: SUPABASE.anonKey, Authorization: `Bearer ${sess.access}` } }).catch(() => {})
    }
    logoutLocal()
  },

  async changeOwnPassword(current: string, next: string) {
    await call('changeOwnPassword', { current, next })
  },

  async saveSupplier(data: Partial<Supplier> & { name: string }): Promise<Supplier> {
    const r = await call('saveSupplier', { data })
    return byId(db.suppliers, r?.id)!
  },

  async createUser(data: { username: string; name: string; email?: string; role: User['role']; supplierId?: string | null; password: string }) {
    const r = await call('createUser', { data })
    return byId(db.users, r?.id)!
  },

  async updateUser(id: string, patch: { name?: string; email?: string; active?: boolean; password?: string }) {
    await call('updateUser', { id, patch })
  },

  async createOrder(order: Omit<Order, 'id' | 'createdAt' | 'createdBy' | 'number'> & { number?: string }, items: Partial<Item>[]): Promise<Order> {
    const r = await call('createOrder', { order, items })
    return byId(db.orders, r?.id)!
  },

  async updateOrder(id: string, patch: Partial<Pick<Order, 'number' | 'orderDate' | 'requiredBy' | 'notes'>>) {
    await call('updateOrder', { id, patch })
  },

  async deleteOrder(id: string) {
    await call('deleteOrder', { id })
  },

  async addItem(orderId: string, data: Partial<Item>) {
    await call('addItem', { orderId, data })
  },

  async updateItem(id: string, patch: Partial<Item>) {
    const p: Partial<Item> = { ...patch }
    delete p.photos
    await call('updateItem', { id, patch: p })
  },

  async deleteItem(id: string) {
    await call('deleteItem', { id })
  },

  async setItemStatus(ids: string[], status: ItemStatus, opts: { date?: string; expectedReadyDate?: string; note?: string } = {}) {
    await call('setItemStatus', { ids, status, opts })
  },

  async setExpectedReady(ids: string[], date: string, note?: string) {
    await call('setExpectedReady', { ids, date, note })
  },

  async approveItems(ids: string[]) {
    await call('approveItems', { ids })
  },

  async rejectItems(ids: string[], reason?: string) {
    await call('rejectItems', { ids, reason })
  },

  async addPhotos(itemId: string, urls: string[], caption?: string) {
    const paden: string[] = []
    for (const u of urls) paden.push(await uploadPhoto(itemId, u))
    await call('addPhotos', { itemId, paden, caption })
  },

  async removePhoto(itemId: string, photoId: string) {
    await call('removePhoto', { itemId, photoId })
  },

  async sendMessage(itemId: string, text: string) {
    await call('sendMessage', { itemId, text }, 'lp_bericht')
  },

  async readMessages(itemId: string) {
    await call('readMessages', { itemId }, 'lp_bericht')
  },

  async addCad(itemId: string, urls: string[], caption?: string) {
    const paden: string[] = []
    for (const u of urls) paden.push(await uploadPhoto(itemId, u))
    await call('addCad', { itemId, paden, caption }, 'lp_cad')
  },

  async setCadNeeded(itemIds: string[], needed: boolean) {
    await call('setCadNeeded', { itemIds, needed }, 'lp_cad_nodig')
  },

  async reviewCad(itemId: string, photoId: string, approve: boolean, note?: string) {
    await call('reviewCad', { itemId, photoId, approve, note }, 'lp_cad')
  },

  async createShipment(data: Omit<Shipment, 'id' | 'createdAt' | 'createdBy' | 'status'>, itemIds: string[]): Promise<Shipment> {
    const r = await call('createShipment', { data, itemIds })
    return byId(db.shipments, r?.id)!
  },

  async updateShipment(id: string, patch: Partial<Shipment>) {
    await call('updateShipment', { id, patch })
  },

  async addItemsToShipment(id: string, itemIds: string[]) {
    await call('addItemsToShipment', { id, itemIds })
  },

  async removeItemFromShipment(itemId: string) {
    await call('removeItemFromShipment', { itemId })
  },

  async updatePacking(itemId: string, patch: Pick<Item, 'packageNo' | 'netWeightKg' | 'grossWeightKg'>) {
    await call('updatePacking', { itemId, patch })
  },

  async setShipmentStatus(id: string, status: ShipmentStatus, date?: string) {
    await call('setShipmentStatus', { id, status, date })
  },

  async deleteShipment(id: string) {
    await call('deleteShipment', { id })
  },

  async saveInvoice(data: Omit<Invoice, 'id' | 'createdAt' | 'createdBy' | 'payments'> & { id?: string }): Promise<Invoice> {
    const r = await call('saveInvoice', { data })
    return byId(db.invoices, r?.id)!
  },

  async deleteInvoice(id: string) {
    await call('deleteInvoice', { id })
  },

  async addPayment(invoiceId: string, p: Omit<Payment, 'id' | 'createdBy'>) {
    await call('addPayment', { invoiceId, p })
  },

  async deletePayment(invoiceId: string, paymentId: string) {
    await call('deletePayment', { invoiceId, paymentId })
  },

  exportJson(): string {
    return JSON.stringify(db, null, 2)
  },

  async importJson(_json: string) {
    throw new Error('Import is only available in the local test version')
  },

  async removeDemoData() {
    throw new Error('Not available: the portal uses the stock-system database')
  },

  async resetEverything() {
    throw new Error('Not available: the portal uses the stock-system database')
  },
}
