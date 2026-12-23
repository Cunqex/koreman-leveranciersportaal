/*
 * Local test store (browser localStorage, demo data). Used when the portal is opened with ?local.
 *
 * Every page reads through `useData()` and writes through `api.*`.
 * The normal portal uses remote.ts (the stock-system database) with the same api; see store.ts.
 */
import { useSyncExternalStore } from 'react'
import type {
  Database,
  Invoice,
  InvoiceLine,
  Item,
  ItemStatus,
  Order,
  Payment,
  Shipment,
  ShipmentStatus,
  Supplier,
  User,
} from '../types'
import { buildSeed, DB_VERSION } from './seed'
import { hashPassword, newSalt, randomId } from '../lib/crypto'
import { STATUS_LABEL, SUPPLIER_SETTABLE, fmtDate, today } from '../lib/format'

const DB_KEY = 'koreman-portal-db'
const SESSION_KEY = 'koreman-portal-session'

let db: Database | null = null
let sessionUserId: string | null = null
const listeners = new Set<() => void>()
let snapshotVersion = 0

function persist() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch (e) {
    // roll back to the last saved state so memory and storage stay in sync
    const raw = localStorage.getItem(DB_KEY)
    if (raw) db = JSON.parse(raw)
    if (e instanceof DOMException && e.name === 'QuotaExceededError')
      throw new Error('Browser storage is full (local mode). Remove some photos or old demo data; this limit disappears once Supabase is connected.')
    throw e
  }
  snapshotVersion++
  listeners.forEach((l) => l())
}

function must(): Database {
  if (!db) throw new Error('Store not initialised')
  return db
}

export async function initStore(): Promise<void> {
  const raw = localStorage.getItem(DB_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Database
      if (parsed.version === DB_VERSION) db = parsed
    } catch {
      /* fall through to seed */
    }
  }
  if (!db) {
    db = await buildSeed(true)
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  }
  sessionUserId = localStorage.getItem(SESSION_KEY)
  if (sessionUserId && !db.users.find((u) => u.id === sessionUserId && u.active)) sessionUserId = null
  // keep tabs in sync
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY && e.newValue) {
      db = JSON.parse(e.newValue)
      snapshotVersion++
      listeners.forEach((l) => l())
    }
    if (e.key === SESSION_KEY) {
      sessionUserId = e.newValue
      snapshotVersion++
      listeners.forEach((l) => l())
    }
  })
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

// ---------------------------------------------------------------- reads

export interface Scoped {
  me: User | null
  db: Database // already filtered to what `me` may see
  supplierName: (id?: string | null) => string
  userName: (id?: string | null) => string
}

let cachedVersion = -1
let cached: Scoped | null = null

function buildScoped(): Scoped {
  const full = must()
  const me = full.users.find((u) => u.id === sessionUserId) ?? null
  let view: Database = full
  if (me && me.role === 'supplier') {
    const sid = me.supplierId
    view = {
      ...full,
      users: full.users.filter((u) => u.id === me.id),
      suppliers: full.suppliers.filter((s) => s.id === sid),
      orders: full.orders.filter((o) => o.supplierId === sid),
      items: full.items.filter((i) => i.supplierId === sid),
      shipments: full.shipments.filter((s) => s.supplierId === sid),
      invoices: full.invoices.filter((i) => i.supplierId === sid),
      events: full.events.filter((e) => e.supplierId === sid),
    }
  }
  return {
    me,
    db: view,
    supplierName: (id) => full.suppliers.find((s) => s.id === id)?.name ?? '—',
    userName: (id) => full.users.find((u) => u.id === id)?.name ?? '—',
  }
}

function getScoped(): Scoped {
  if (cachedVersion !== snapshotVersion || !cached) {
    cached = buildScoped()
    cachedVersion = snapshotVersion
  }
  return cached
}

export function useData(): Scoped {
  return useSyncExternalStore(subscribe, getScoped)
}

// ---------------------------------------------------------------- helpers

function me(): User {
  const u = must().users.find((x) => x.id === sessionUserId)
  if (!u) throw new Error('Not logged in')
  return u
}

function requireAdmin(): User {
  const u = me()
  if (u.role !== 'admin') throw new Error('Only Koreman admins can do this')
  return u
}

function requireSupplierAccess(supplierId: string): User {
  const u = me()
  if (u.role === 'admin') return u
  if (u.supplierId !== supplierId) throw new Error('No access to this supplier')
  return u
}

function log(entity: Database['events'][number]['entity'], entityId: string, supplierId: string | null | undefined, text: string) {
  const d = must()
  d.events.unshift({ id: randomId('e_'), at: new Date().toISOString(), userId: me().id, supplierId, entity, entityId, text })
  if (d.events.length > 2000) d.events.length = 2000
}

function clean<T extends object>(obj: T): T {
  // drop undefined so JSON stays tidy
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T
}

function nextOrderNumber(kind: 'order' | 'proposal' = 'order'): string {
  const year = new Date().getFullYear()
  const prefix = `${kind === 'proposal' ? 'PR' : 'KO'}-${year}-`
  const nums = must()
    .orders.filter((o) => o.number.startsWith(prefix))
    .map((o) => parseInt(o.number.slice(prefix.length), 10))
    .filter((n) => !isNaN(n))
  const n = (nums.length ? Math.max(...nums) : 0) + 1
  return prefix + String(n).padStart(4, '0')
}

export function suggestOrderNumber(kind: 'order' | 'proposal' = 'order'): string {
  return nextOrderNumber(kind)
}

export function suggestShipmentReference(supplierId: string): string {
  const year = new Date().getFullYear()
  const count = must().shipments.filter((s) => s.supplierId === supplierId && s.createdAt.startsWith(String(year))).length
  return `SHIP-${year}-${String(count + 1).padStart(2, '0')}`
}

// ---------------------------------------------------------------- auth

export const api = {
  async login(username: string, password: string): Promise<User> {
    const u = must().users.find((x) => x.username.toLowerCase() === username.trim().toLowerCase())
    if (!u || !u.active) throw new Error('Unknown username or password')
    const h = await hashPassword(password, u.salt)
    if (h !== u.passwordHash) throw new Error('Unknown username or password')
    sessionUserId = u.id
    localStorage.setItem(SESSION_KEY, u.id)
    snapshotVersion++
    listeners.forEach((l) => l())
    return u
  },

  logout() {
    sessionUserId = null
    localStorage.removeItem(SESSION_KEY)
    snapshotVersion++
    listeners.forEach((l) => l())
  },

  async changeOwnPassword(current: string, next: string) {
    const u = me()
    if ((await hashPassword(current, u.salt)) !== u.passwordHash) throw new Error('Current password is wrong')
    if (next.length < 8) throw new Error('New password needs at least 8 characters')
    u.salt = newSalt()
    u.passwordHash = await hashPassword(next, u.salt)
    persist()
  },

  // ------------------------------------------------------------ suppliers & users (admin)

  async saveSupplier(data: Partial<Supplier> & { name: string }): Promise<Supplier> {
    requireAdmin()
    const d = must()
    if (data.id) {
      const s = d.suppliers.find((x) => x.id === data.id)
      if (!s) throw new Error('Supplier not found')
      Object.assign(s, clean(data))
      log('supplier', s.id, s.id, `Supplier ${s.name} updated`)
      persist()
      return s
    }
    const s: Supplier = clean({
      currency: 'EUR',
      paymentTermsDays: 30,
      ...data,
      id: randomId('s_'),
      createdAt: new Date().toISOString(),
    })
    d.suppliers.push(s)
    log('supplier', s.id, s.id, `Supplier ${s.name} added`)
    persist()
    return s
  },

  async createUser(data: { username: string; name: string; email?: string; role: User['role']; supplierId?: string | null; password: string }) {
    requireAdmin()
    const d = must()
    const username = data.username.trim().toLowerCase()
    if (!username) throw new Error('Username is required')
    if (d.users.some((u) => u.username.toLowerCase() === username)) throw new Error('Username already exists')
    if (data.role === 'supplier' && !data.supplierId) throw new Error('Pick the supplier this account belongs to')
    if (data.password.length < 8) throw new Error('Password needs at least 8 characters')
    const salt = newSalt()
    const u: User = {
      id: randomId('u_'),
      username,
      name: data.name || username,
      email: data.email,
      role: data.role,
      supplierId: data.role === 'supplier' ? data.supplierId : null,
      salt,
      passwordHash: await hashPassword(data.password, salt),
      active: true,
      createdAt: new Date().toISOString(),
    }
    d.users.push(u)
    log('user', u.id, u.supplierId, `Account ${u.username} created`)
    persist()
    return u
  },

  async updateUser(id: string, patch: { name?: string; email?: string; active?: boolean; password?: string }) {
    const admin = requireAdmin()
    const u = must().users.find((x) => x.id === id)
    if (!u) throw new Error('User not found')
    if (patch.active === false && u.id === admin.id) throw new Error('You cannot deactivate your own account')
    if (patch.name !== undefined) u.name = patch.name
    if (patch.email !== undefined) u.email = patch.email
    if (patch.active !== undefined) u.active = patch.active
    if (patch.password) {
      if (patch.password.length < 8) throw new Error('Password needs at least 8 characters')
      u.salt = newSalt()
      u.passwordHash = await hashPassword(patch.password, u.salt)
    }
    persist()
  },

  // ------------------------------------------------------------ orders & items

  async createOrder(order: Omit<Order, 'id' | 'createdAt' | 'createdBy' | 'number'> & { number?: string }, items: Partial<Item>[]): Promise<Order> {
    const u = requireSupplierAccess(order.supplierId)
    const d = must()
    const number = (order.number || '').trim() || nextOrderNumber(order.kind)
    if (d.orders.some((o) => o.number === number)) throw new Error(`Order number ${number} already exists`)
    if (!items.length) throw new Error('Add at least one rug or sample')
    const o: Order = clean({ ...order, number, id: randomId('o_'), createdBy: u.id, createdAt: new Date().toISOString() })
    d.orders.push(o)
    items.forEach((it, idx) => d.items.push(newItem(o, it, idx + 1, u)))
    const what = o.kind === 'proposal' ? 'Design proposal' : 'Order'
    log('order', o.id, o.supplierId, `${what} ${o.number} created with ${items.length} item(s)${u.role === 'supplier' ? ' (awaiting Koreman approval)' : ''}`)
    persist()
    return o
  },

  async updateOrder(id: string, patch: Partial<Pick<Order, 'number' | 'orderDate' | 'requiredBy' | 'notes'>>) {
    const o = must().orders.find((x) => x.id === id)
    if (!o) throw new Error('Order not found')
    const u = requireSupplierAccess(o.supplierId)
    if (u.role === 'supplier' && o.createdBy !== u.id) throw new Error('Only Koreman can change this order')
    Object.assign(o, patch)
    log('order', o.id, o.supplierId, `Order ${o.number} details updated`)
    persist()
  },

  async deleteOrder(id: string) {
    const d = must()
    const o = d.orders.find((x) => x.id === id)
    if (!o) return
    const u = requireSupplierAccess(o.supplierId)
    const items = d.items.filter((i) => i.orderId === id)
    if (u.role === 'supplier' && (o.createdBy !== u.id || items.some((i) => i.approval !== 'pending' && i.approval !== 'rejected')))
      throw new Error('Only Koreman can delete this order')
    if (items.some((i) => i.shipmentId)) throw new Error('Some items are already in a shipment. Remove them from the shipment first.')
    d.items = d.items.filter((i) => i.orderId !== id)
    d.orders = d.orders.filter((x) => x.id !== id)
    log('order', id, o.supplierId, `Order ${o.number} deleted`)
    persist()
  },

  async addItem(orderId: string, data: Partial<Item>) {
    const d = must()
    const o = d.orders.find((x) => x.id === orderId)
    if (!o) throw new Error('Order not found')
    const u = requireSupplierAccess(o.supplierId)
    const lineNo = Math.max(0, ...d.items.filter((i) => i.orderId === orderId).map((i) => i.lineNo)) + 1
    const it = newItem(o, data, lineNo, u)
    d.items.push(it)
    log('item', it.id, o.supplierId, `Item added to ${o.number}: ${it.design}${it.approval === 'pending' ? ' (awaiting Koreman approval)' : ''}`)
    persist()
  },

  async updateItem(id: string, patch: Partial<Item>) {
    const d = must()
    const it = d.items.find((x) => x.id === id)
    if (!it) throw new Error('Item not found')
    const u = requireSupplierAccess(it.supplierId)
    // fields a supplier may not touch
    const p = { ...patch }
    delete p.id
    delete p.orderId
    delete p.supplierId
    delete p.status
    delete p.shipmentId
    delete p.approval
    delete p.createdBy
    if (u.role === 'supplier') {
      delete p.koremanNote
      if (it.approval !== 'pending') {
        // after approval the supplier may only change its own note and dates
        const allowed: (keyof Item)[] = ['supplierNote', 'expectedReadyDate', 'packageNo', 'netWeightKg', 'grossWeightKg']
        for (const k of Object.keys(p) as (keyof Item)[]) if (!allowed.includes(k)) delete p[k]
      }
    }
    const noteChanged = p.supplierNote !== undefined && p.supplierNote !== it.supplierNote
    Object.assign(it, p, { updatedAt: new Date().toISOString() })
    log('item', it.id, it.supplierId, noteChanged && p.supplierNote ? `Note: ${p.supplierNote}` : `Details updated`)
    persist()
  },

  async deleteItem(id: string) {
    const d = must()
    const it = d.items.find((x) => x.id === id)
    if (!it) return
    const u = requireSupplierAccess(it.supplierId)
    if (u.role === 'supplier' && it.approval !== 'pending' && it.approval !== 'rejected') throw new Error('Only Koreman can delete this item')
    if (it.shipmentId) throw new Error('Item is in a shipment. Remove it from the shipment first.')
    d.items = d.items.filter((x) => x.id !== id)
    log('item', id, it.supplierId, `Item ${it.design} removed`)
    persist()
  },

  /** Change status of one or more items, with optional dates and note. */
  async setItemStatus(
    ids: string[],
    status: ItemStatus,
    opts: { date?: string; expectedReadyDate?: string; note?: string } = {},
  ) {
    const u = me()
    const d = must()
    if (u.role === 'supplier' && !SUPPLIER_SETTABLE.includes(status)) throw new Error('This status follows from the shipment')
    const date = opts.date || today()
    for (const id of ids) {
      const it = d.items.find((x) => x.id === id)
      if (!it) continue
      requireSupplierAccess(it.supplierId)
      if (it.status === 'cancelled' && u.role === 'supplier') continue
      if (u.role === 'supplier' && (it.status === 'shipped' || it.status === 'delivered')) continue
      if (u.role === 'supplier' && (it.approval === 'pending' || it.approval === 'rejected')) {
        if (ids.length === 1) throw new Error('Koreman has to approve this item first')
        continue
      }
      if (it.approval === 'pending') it.approval = 'approved' // Koreman changing the status counts as approval
      it.status = status
      if (status === 'confirmed') it.confirmedDate = date
      if (status === 'in_production') {
        it.productionStartDate = date
        it.confirmedDate ||= date
      }
      if (status === 'ready') {
        it.readyDate = date
        it.confirmedDate ||= date
      }
      if (opts.expectedReadyDate) it.expectedReadyDate = opts.expectedReadyDate
      if (opts.note) it.supplierNote = opts.note
      it.updatedAt = new Date().toISOString()
      let text = `Status → ${STATUS_LABEL[status]}`
      if (opts.expectedReadyDate) text += ` · expected ready ${fmtDate(opts.expectedReadyDate)}`
      if (opts.note) text += ` · ${opts.note}`
      log('item', it.id, it.supplierId, text)
    }
    persist()
  },

  async setExpectedReady(ids: string[], date: string, note?: string) {
    const d = must()
    for (const id of ids) {
      const it = d.items.find((x) => x.id === id)
      if (!it) continue
      requireSupplierAccess(it.supplierId)
      it.expectedReadyDate = date
      if (note) it.supplierNote = note
      it.updatedAt = new Date().toISOString()
      log('item', it.id, it.supplierId, `Expected ready date → ${fmtDate(date)}${note ? ' · ' + note : ''}`)
    }
    persist()
  },

  async approveItems(ids: string[]) {
    requireAdmin()
    const d = must()
    const date = today()
    for (const id of ids) {
      const it = d.items.find((x) => x.id === id)
      if (!it || it.approval !== 'pending') continue
      it.approval = 'approved'
      if (it.status === 'new') {
        it.status = 'confirmed'
        it.confirmedDate = date
      }
      it.updatedAt = new Date().toISOString()
      log('item', it.id, it.supplierId, 'Approved by Koreman')
    }
    persist()
  },

  async rejectItems(ids: string[], reason?: string) {
    requireAdmin()
    const d = must()
    for (const id of ids) {
      const it = d.items.find((x) => x.id === id)
      if (!it || it.approval !== 'pending') continue
      it.approval = 'rejected'
      it.status = 'cancelled'
      if (reason) it.koremanNote = reason
      it.updatedAt = new Date().toISOString()
      log('item', it.id, it.supplierId, `Rejected by Koreman${reason ? ' · ' + reason : ''}`)
    }
    persist()
  },

  async addPhotos(itemId: string, urls: string[], caption?: string) {
    const it = must().items.find((x) => x.id === itemId)
    if (!it) throw new Error('Item not found')
    const u = requireSupplierAccess(it.supplierId)
    const at = new Date().toISOString()
    it.photos = [...(it.photos ?? []), ...urls.map((url) => ({ id: randomId('ph_'), url, at, by: u.id, caption }))]
    it.updatedAt = at
    log('item', it.id, it.supplierId, `${urls.length} photo(s) added${caption ? ' · ' + caption : ''}`)
    persist()
  },

  async sendMessage(itemId: string, text: string) {
    const it = must().items.find((x) => x.id === itemId)
    if (!it) throw new Error('Item not found')
    const u = requireSupplierAccess(it.supplierId)
    if (!text.trim()) throw new Error('Type a message first')
    it.messages = [...(it.messages ?? []).map((m) => (m.by === u.id ? m : { ...m, read: true })), { id: randomId('m_'), at: new Date().toISOString(), by: u.id, text: text.trim() }]
    persist()
  },

  async readMessages(itemId: string) {
    const it = must().items.find((x) => x.id === itemId)
    if (!it) return
    const u = requireSupplierAccess(it.supplierId)
    it.messages = (it.messages ?? []).map((m) => (m.by === u.id ? m : { ...m, read: true }))
    persist()
  },

  async addCad(itemId: string, urls: string[], caption?: string) {
    const it = must().items.find((x) => x.id === itemId)
    if (!it) throw new Error('Item not found')
    const u = requireSupplierAccess(it.supplierId)
    const at = new Date().toISOString()
    const cadStatus = u.role === 'admin' ? ('approved' as const) : ('pending' as const)
    it.photos = [...(it.photos ?? []), ...urls.map((url) => ({ id: randomId('ph_'), url, at, by: u.id, caption, kind: 'cad' as const, cadStatus }))]
    it.cad = cadStatus
    it.updatedAt = at
    log('item', it.id, it.supplierId, `CAD uploaded${caption ? ' · ' + caption : ''}`)
    persist()
  },

  async setCadNeeded(itemIds: string[], needed: boolean) {
    for (const id of itemIds) {
      const it = must().items.find((x) => x.id === id)
      if (!it) throw new Error('Item not found')
      if (requireSupplierAccess(it.supplierId).role !== 'admin') throw new Error('Only Koreman can do this')
      if (!it.photos?.some((p) => p.kind === 'cad')) it.cad = needed ? 'requested' : 'notNeeded'
    }
    persist()
  },

  async reviewCad(itemId: string, photoId: string, approve: boolean, note?: string) {
    const it = must().items.find((x) => x.id === itemId)
    const ph = it?.photos?.find((p) => p.id === photoId && p.kind === 'cad')
    if (!it || !ph) throw new Error('CAD not found')
    if (requireSupplierAccess(it.supplierId).role !== 'admin') throw new Error('Only Koreman can do this')
    ph.cadStatus = approve ? 'approved' : 'rejected'
    ph.cadNote = note
    const cads = it.photos!.filter((p) => p.kind === 'cad')
    it.cad = cads.some((p) => p.cadStatus === 'pending') ? 'pending' : cads[cads.length - 1].cadStatus
    it.updatedAt = new Date().toISOString()
    log('item', it.id, it.supplierId, `CAD ${approve ? 'approved' : 'rejected'} by Koreman${note ? ' · ' + note : ''}`)
    persist()
  },

  async removePhoto(itemId: string, photoId: string) {
    const it = must().items.find((x) => x.id === itemId)
    if (!it) return
    const u = requireSupplierAccess(it.supplierId)
    const ph = it.photos?.find((p) => p.id === photoId)
    if (!ph) return
    if (u.role === 'supplier' && ph.by !== u.id) throw new Error('You can only remove your own photos')
    it.photos = it.photos!.filter((p) => p.id !== photoId)
    log('item', it.id, it.supplierId, 'Photo removed')
    persist()
  },

  // ------------------------------------------------------------ shipments

  async createShipment(data: Omit<Shipment, 'id' | 'createdAt' | 'createdBy' | 'status'>, itemIds: string[]): Promise<Shipment> {
    const u = requireSupplierAccess(data.supplierId)
    const d = must()
    const s: Shipment = clean({ ...data, status: 'preparing' as ShipmentStatus, id: randomId('sh_'), createdBy: u.id, createdAt: new Date().toISOString() })
    d.shipments.push(s)
    attachItems(s, itemIds)
    log('shipment', s.id, s.supplierId, `Shipment ${s.reference} created with ${itemIds.length} item(s)`)
    persist()
    return s
  },

  async updateShipment(id: string, patch: Partial<Shipment>) {
    const d = must()
    const s = d.shipments.find((x) => x.id === id)
    if (!s) throw new Error('Shipment not found')
    requireSupplierAccess(s.supplierId)
    const p = { ...patch }
    delete p.id
    delete p.supplierId
    delete p.status
    Object.assign(s, p)
    log('shipment', s.id, s.supplierId, `Shipment ${s.reference} details updated`)
    persist()
  },

  async addItemsToShipment(id: string, itemIds: string[]) {
    const s = must().shipments.find((x) => x.id === id)
    if (!s) throw new Error('Shipment not found')
    requireSupplierAccess(s.supplierId)
    attachItems(s, itemIds)
    log('shipment', s.id, s.supplierId, `${itemIds.length} item(s) added to ${s.reference}`)
    persist()
  },

  async removeItemFromShipment(itemId: string) {
    const d = must()
    const it = d.items.find((x) => x.id === itemId)
    if (!it || !it.shipmentId) return
    const s = d.shipments.find((x) => x.id === it.shipmentId)
    requireSupplierAccess(it.supplierId)
    if (s && s.status === 'arrived' && me().role !== 'admin') throw new Error('Shipment already arrived')
    it.shipmentId = null
    if (it.status === 'shipped' || it.status === 'delivered') it.status = 'ready'
    it.updatedAt = new Date().toISOString()
    log('item', it.id, it.supplierId, `Removed from shipment ${s?.reference ?? ''}`)
    persist()
  },

  async updatePacking(itemId: string, patch: Pick<Item, 'packageNo' | 'netWeightKg' | 'grossWeightKg'>) {
    const it = must().items.find((x) => x.id === itemId)
    if (!it) throw new Error('Item not found')
    requireSupplierAccess(it.supplierId)
    Object.assign(it, patch, { updatedAt: new Date().toISOString() })
    persist()
  },

  async setShipmentStatus(id: string, status: ShipmentStatus, date?: string) {
    const d = must()
    const s = d.shipments.find((x) => x.id === id)
    if (!s) throw new Error('Shipment not found')
    const u = requireSupplierAccess(s.supplierId)
    if (u.role === 'supplier' && s.status === 'arrived') throw new Error('Shipment already arrived; ask Koreman to change it')
    s.status = status
    const dt = date || today()
    if (status === 'shipped') s.departureDate = s.departureDate || dt
    if (status === 'arrived') s.arrivedDate = dt
    const items = d.items.filter((i) => i.shipmentId === s.id && i.status !== 'cancelled')
    for (const it of items) {
      it.status = status === 'preparing' ? 'ready' : status === 'shipped' ? 'shipped' : 'delivered'
      if (status !== 'preparing') it.readyDate ||= s.departureDate
      it.updatedAt = new Date().toISOString()
    }
    log('shipment', s.id, s.supplierId, `Shipment ${s.reference} marked as ${status}`)
    persist()
  },

  async deleteShipment(id: string) {
    const d = must()
    const s = d.shipments.find((x) => x.id === id)
    if (!s) return
    requireSupplierAccess(s.supplierId)
    if (s.status !== 'preparing') throw new Error('Only shipments that are still being prepared can be deleted')
    d.items.filter((i) => i.shipmentId === id).forEach((i) => (i.shipmentId = null))
    d.shipments = d.shipments.filter((x) => x.id !== id)
    d.invoices.filter((i) => i.shipmentId === id).forEach((i) => (i.shipmentId = null))
    log('shipment', id, s.supplierId, `Shipment ${s.reference} deleted`)
    persist()
  },

  // ------------------------------------------------------------ invoices

  async saveInvoice(data: Omit<Invoice, 'id' | 'createdAt' | 'createdBy' | 'payments'> & { id?: string }): Promise<Invoice> {
    const u = requireSupplierAccess(data.supplierId)
    const d = must()
    if (!data.number.trim()) throw new Error('Invoice number is required')
    const dup = d.invoices.find((i) => i.supplierId === data.supplierId && i.number === data.number && i.id !== data.id)
    if (dup) throw new Error(`Invoice ${data.number} already exists`)
    const lines: InvoiceLine[] = data.lines
      .filter((l) => l.description.trim() || l.unitPrice)
      .map((l) => ({ ...l, id: l.id || randomId('l_') }))
    if (data.id) {
      const inv = d.invoices.find((i) => i.id === data.id)
      if (!inv) throw new Error('Invoice not found')
      if (u.role === 'supplier' && inv.payments.length) throw new Error('This invoice already has payments; ask Koreman to change it')
      Object.assign(inv, clean({ ...data, lines }))
      log('invoice', inv.id, inv.supplierId, `Invoice ${inv.number} updated`)
      persist()
      return inv
    }
    const inv: Invoice = clean({ ...data, lines, id: randomId('inv_'), payments: [], createdBy: u.id, createdAt: new Date().toISOString() })
    d.invoices.push(inv)
    log('invoice', inv.id, inv.supplierId, `Invoice ${inv.number} created`)
    persist()
    return inv
  },

  async deleteInvoice(id: string) {
    const d = must()
    const inv = d.invoices.find((i) => i.id === id)
    if (!inv) return
    requireSupplierAccess(inv.supplierId)
    if (inv.payments.length) throw new Error('Invoice has payments and cannot be deleted')
    d.invoices = d.invoices.filter((i) => i.id !== id)
    log('invoice', id, inv.supplierId, `Invoice ${inv.number} deleted`)
    persist()
  },

  async addPayment(invoiceId: string, p: Omit<Payment, 'id' | 'createdBy'>) {
    const u = requireAdmin()
    const inv = must().invoices.find((i) => i.id === invoiceId)
    if (!inv) throw new Error('Invoice not found')
    if (!(p.amount > 0)) throw new Error('Amount must be more than 0')
    inv.payments.push({ ...p, id: randomId('p_'), createdBy: u.id })
    log('invoice', inv.id, inv.supplierId, `Payment of ${inv.currency} ${p.amount.toFixed(2)} recorded on ${inv.number}`)
    persist()
  },

  async deletePayment(invoiceId: string, paymentId: string) {
    requireAdmin()
    const inv = must().invoices.find((i) => i.id === invoiceId)
    if (!inv) return
    inv.payments = inv.payments.filter((p) => p.id !== paymentId)
    log('invoice', inv.id, inv.supplierId, `Payment removed from ${inv.number}`)
    persist()
  },

  // ------------------------------------------------------------ data management (admin)

  exportJson(): string {
    requireAdmin()
    return JSON.stringify(must(), null, 2)
  },

  async importJson(json: string) {
    requireAdmin()
    const parsed = JSON.parse(json) as Database
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.items)) throw new Error('This is not a portal backup file')
    db = parsed
    persist()
  },

  async removeDemoData() {
    requireAdmin()
    const d = must()
    d.orders = d.orders.filter((o) => !o.id.startsWith('o_demo'))
    d.items = d.items.filter((i) => !i.id.startsWith('i_d'))
    d.shipments = d.shipments.filter((s) => !s.id.startsWith('sh_demo'))
    d.invoices = d.invoices.filter((i) => !i.id.startsWith('inv_demo'))
    d.events = d.events.filter((e) => !['e1', 'e2', 'e3'].includes(e.id))
    persist()
  },

  async resetEverything() {
    requireAdmin()
    db = await buildSeed(true)
    persist()
  },
}

function newItem(o: Order, data: Partial<Item>, lineNo: number, by?: User): Item {
  const supplierMade = by?.role === 'supplier'
  return clean({
    kind: 'rug',
    design: '',
    quantity: 1,
    pricingUnit: 'm2',
    shape: 'rectangle',
    status: 'new',
    ...data,
    ...(supplierMade ? { status: 'new' as ItemStatus, approval: 'pending' as const, koremanNote: undefined } : {}),
    createdBy: by?.id,
    id: randomId('i_'),
    orderId: o.id,
    supplierId: o.supplierId,
    lineNo,
    updatedAt: new Date().toISOString(),
  } as Item)
}

function attachItems(s: Shipment, itemIds: string[]) {
  const d = must()
  for (const id of itemIds) {
    const it = d.items.find((x) => x.id === id)
    if (!it) continue
    if (it.supplierId !== s.supplierId) throw new Error('Item belongs to another supplier')
    if (it.status === 'cancelled') continue
    if (it.approval === 'pending') throw new Error(`${it.design} still needs Koreman's approval`)
    if (it.shipmentId && it.shipmentId !== s.id) {
      const other = d.shipments.find((x) => x.id === it.shipmentId)
      throw new Error(`${it.design} is already in shipment ${other?.reference ?? ''}`)
    }
    it.shipmentId = s.id
    if (s.status === 'shipped') it.status = 'shipped'
    else if (s.status === 'arrived') it.status = 'delivered'
    else if (!['ready'].includes(it.status)) {
      it.status = 'ready'
      it.readyDate ||= today()
    }
    it.updatedAt = new Date().toISOString()
  }
}
