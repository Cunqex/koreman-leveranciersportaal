import type { Invoice, Item, ItemKind, ItemStatus, ShipmentMethod, ShipmentStatus } from '../types'

export const ITEM_STATUSES: ItemStatus[] = [
  'new',
  'confirmed',
  'in_production',
  'ready',
  'shipped',
  'delivered',
  'on_hold',
  'cancelled',
]

export const STATUS_LABEL: Record<ItemStatus, string> = {
  new: 'Awaiting confirmation',
  confirmed: 'Confirmed',
  in_production: 'In production',
  ready: 'Ready',
  shipped: 'Shipped',
  delivered: 'Delivered',
  on_hold: 'On hold',
  cancelled: 'Cancelled',
}

export const STATUS_HINT: Record<ItemStatus, string> = {
  new: 'Order placed by Koreman, supplier still has to confirm',
  confirmed: 'Supplier accepted the order',
  in_production: 'Weaving / production has started',
  ready: 'Finished and waiting for shipment',
  shipped: 'On its way to the Netherlands',
  delivered: 'Arrived at Koreman',
  on_hold: 'Paused, see note',
  cancelled: 'Will not be produced',
}

// Statuses a supplier may set by hand. Shipped / delivered follow from the shipment.
export const SUPPLIER_SETTABLE: ItemStatus[] = ['confirmed', 'in_production', 'ready', 'on_hold']
export const ADMIN_SETTABLE: ItemStatus[] = ['new', 'confirmed', 'in_production', 'ready', 'on_hold', 'cancelled', 'delivered']

export const OPEN_STATUSES: ItemStatus[] = ['new', 'confirmed', 'in_production', 'ready', 'on_hold']

export const KIND_LABEL: Record<ItemKind, string> = { rug: 'Rug', sample: 'Sample', other: 'Other' }

export const SHIPMENT_STATUS_LABEL: Record<ShipmentStatus, string> = {
  preparing: 'Preparing',
  shipped: 'Shipped',
  arrived: 'Arrived',
}

export const METHOD_LABEL: Record<ShipmentMethod, string> = {
  sea: 'Sea freight',
  air: 'Air freight',
  courier: 'Courier (DHL/FedEx/UPS)',
  road: 'Road',
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function fmtDate(d?: string | null): string {
  if (!d) return '—'
  const date = new Date(d.length === 10 ? d + 'T00:00:00' : d)
  if (isNaN(date.getTime())) return d
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function fmtDateTime(d?: string | null): string {
  if (!d) return '—'
  const date = new Date(d)
  return date.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function money(amount: number, currency = 'EUR'): string {
  try {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(amount || 0)
  } catch {
    return `${currency} ${(amount || 0).toFixed(2)}`
  }
}

export function areaM2(item: Pick<Item, 'widthCm' | 'lengthCm'>): number {
  if (!item.widthCm || !item.lengthCm) return 0
  return Math.round(((item.widthCm * item.lengthCm) / 10000) * 100) / 100
}

export function sizeLabel(item: Pick<Item, 'widthCm' | 'lengthCm' | 'shape'>): string {
  if (!item.widthCm && !item.lengthCm) return '—'
  if (item.shape === 'round') return `Ø ${item.widthCm} cm`
  return `${item.widthCm ?? '?'} × ${item.lengthCm ?? '?'} cm`
}

export function itemAmount(item: Item): number {
  const price = item.unitPrice ?? 0
  if (item.pricingUnit === 'm2') return Math.round(areaM2(item) * price * item.quantity * 100) / 100
  return Math.round(price * item.quantity * 100) / 100
}

export function itemTitle(item: Item): string {
  return [item.design, item.quality, item.color].filter(Boolean).join(' · ')
}

export function invoiceTotal(inv: Invoice): number {
  return Math.round(inv.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0) * 100) / 100
}

export function invoicePaid(inv: Invoice): number {
  return Math.round(inv.payments.reduce((s, p) => s + p.amount, 0) * 100) / 100
}

export function invoiceBalance(inv: Invoice): number {
  return Math.round((invoiceTotal(inv) - invoicePaid(inv)) * 100) / 100
}

export type InvoiceState = 'paid' | 'partly_paid' | 'overdue' | 'open'

export function invoiceState(inv: Invoice): InvoiceState {
  const bal = invoiceBalance(inv)
  if (bal <= 0.005 && invoiceTotal(inv) > 0) return 'paid'
  if (inv.dueDate && inv.dueDate < today()) return 'overdue'
  if (invoicePaid(inv) > 0) return 'partly_paid'
  return 'open'
}

export const INVOICE_STATE_LABEL: Record<InvoiceState, string> = {
  paid: 'Paid',
  partly_paid: 'Partly paid',
  overdue: 'Overdue',
  open: 'Open',
}

export function isLate(item: Item): boolean {
  return (
    !!item.expectedReadyDate &&
    item.expectedReadyDate < today() &&
    ['new', 'confirmed', 'in_production', 'on_hold'].includes(item.status)
  )
}

export function num(v: FormDataEntryValue | null | undefined): number | undefined {
  if (v === null || v === undefined || v === '') return undefined
  const n = Number(String(v).replace(',', '.'))
  return isNaN(n) ? undefined : n
}

export function str(v: FormDataEntryValue | null | undefined): string | undefined {
  const s = v == null ? '' : String(v).trim()
  return s === '' ? undefined : s
}

/** Messages on this item from the other side (supplier vs Koreman) that are not read yet. */
export function unreadMessages(item: Item, me: { id: string; role: string } | null | undefined): number {
  if (!me) return 0
  const mine = (by: string) => (me.role === 'admin' ? by.startsWith('k') || by === me.id : by === me.id || by.startsWith('a'))
  return (item.messages ?? []).filter((m) => !m.read && !mine(m.by)).length
}

const SHAPE_LABEL = { rectangle: 'Rectangle', round: 'Round', oval: 'Oval', custom: 'Custom shape' } as const
export function shapeLabel(item: Pick<Item, 'shape' | 'shapeText'>): string | undefined {
  return item.shapeText || (item.shape ? SHAPE_LABEL[item.shape] : undefined)
}
