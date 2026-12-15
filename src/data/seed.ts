import type { Database, Item } from '../types'
import { hashPassword, newSalt } from '../lib/crypto'
import { addDays, today } from '../lib/format'

export const DEFAULT_ACCOUNTS = [
  { username: 'koreman', password: 'Koreman2026!', name: 'Koreman Admin', role: 'admin' as const },
  { username: 'rajeev', password: 'Rajeev2026!', name: 'Rajeev', role: 'supplier' as const },
]

export const DB_VERSION = 1

export async function buildSeed(withDemo = true): Promise<Database> {
  const now = new Date().toISOString()
  const t = today()

  const users = []
  for (const acc of DEFAULT_ACCOUNTS) {
    const salt = newSalt()
    users.push({
      id: acc.role === 'admin' ? 'u_admin' : 'u_rajeev',
      username: acc.username,
      name: acc.name,
      role: acc.role,
      supplierId: acc.role === 'supplier' ? 's_rajeev' : null,
      salt,
      passwordHash: await hashPassword(acc.password, salt),
      active: true,
      createdAt: now,
    })
  }

  const db: Database = {
    version: DB_VERSION,
    users,
    suppliers: [
      {
        id: 's_rajeev',
        name: 'Rajeev',
        contactName: 'Rajeev',
        country: 'India',
        currency: 'EUR',
        paymentTermsDays: 30,
        createdAt: now,
      },
    ],
    orders: [],
    items: [],
    shipments: [],
    invoices: [],
    events: [],
  }

  if (!withDemo) return db

  // ---- Demo data so the screens are not empty on first visit ----
  db.orders.push(
    { id: 'o_demo1', number: 'KO-2026-0001', supplierId: 's_rajeev', orderDate: addDays(t, -60), requiredBy: addDays(t, 20), notes: 'Demo order', createdBy: 'u_admin', createdAt: now },
    { id: 'o_demo2', number: 'KO-2026-0002', supplierId: 's_rajeev', orderDate: addDays(t, -10), requiredBy: addDays(t, 75), notes: 'Demo order: samples + custom rug', createdBy: 'u_admin', createdAt: now },
  )
  const base = { supplierId: 's_rajeev', pricingUnit: 'm2' as const, quantity: 1, updatedAt: now, shape: 'rectangle' as const }
  const items: Item[] = [
    { ...base, id: 'i_d1', orderId: 'o_demo1', lineNo: 1, kind: 'rug', design: 'Sahara', quality: 'Hand knotted wool/silk', color: 'Sand', widthCm: 250, lengthCm: 350, unitPrice: 165, customerReference: 'Fam. Jansen', status: 'shipped', confirmedDate: addDays(t, -58), productionStartDate: addDays(t, -55), expectedReadyDate: addDays(t, -12), readyDate: addDays(t, -14), shipmentId: 'sh_demo1', packageNo: '1', netWeightKg: 38, grossWeightKg: 41 },
    { ...base, id: 'i_d2', orderId: 'o_demo1', lineNo: 2, kind: 'rug', design: 'Atlas', quality: 'Hand tufted wool', color: 'Charcoal', widthCm: 200, lengthCm: 300, unitPrice: 95, customerReference: 'Showroom', status: 'ready', confirmedDate: addDays(t, -58), productionStartDate: addDays(t, -50), expectedReadyDate: addDays(t, -5), readyDate: addDays(t, -3) },
    { ...base, id: 'i_d3', orderId: 'o_demo1', lineNo: 3, kind: 'rug', design: 'Nomad', quality: 'Hand knotted wool', color: 'Rust', widthCm: 300, lengthCm: 400, unitPrice: 140, customerReference: 'Dhr. de Vries', status: 'in_production', confirmedDate: addDays(t, -57), productionStartDate: addDays(t, -45), expectedReadyDate: addDays(t, -2), supplierNote: 'Washing takes a few days longer' },
    { ...base, id: 'i_d4', orderId: 'o_demo2', lineNo: 1, kind: 'rug', design: 'Custom round', quality: 'Hand knotted wool/silk', color: 'Ivory/Gold', shape: 'round', widthCm: 300, lengthCm: 300, unitPrice: 180, customerReference: 'Project Villa Wassenaar', status: 'confirmed', confirmedDate: addDays(t, -8), expectedReadyDate: addDays(t, 60) },
    { ...base, id: 'i_d5', orderId: 'o_demo2', lineNo: 2, kind: 'sample', design: 'Sahara', quality: 'Hand knotted wool/silk', color: '6 colour options', widthCm: 50, lengthCm: 50, quantity: 6, pricingUnit: 'piece', unitPrice: 25, status: 'new' },
  ]
  db.items.push(...items)
  db.shipments.push({ id: 'sh_demo1', supplierId: 's_rajeev', reference: 'SHIP-2026-01', method: 'air', carrier: 'DHL', trackingNumber: '1234567890', status: 'shipped', departureDate: addDays(t, -2), etaDate: addDays(t, 5), createdBy: 'u_rajeev', createdAt: now })
  db.invoices.push({
    id: 'inv_demo1', supplierId: 's_rajeev', number: 'RJ/2026/045', date: addDays(t, -2), dueDate: addDays(t, 28), currency: 'EUR', shipmentId: 'sh_demo1',
    lines: [
      { id: 'l1', itemId: 'i_d1', description: 'Sahara 250 × 350 cm (8.75 m²)', quantity: 8.75, unitPrice: 165 },
      { id: 'l2', itemId: null, description: 'Air freight', quantity: 1, unitPrice: 120 },
    ],
    payments: [{ id: 'p1', date: addDays(t, -1), amount: 500, reference: 'Advance', createdBy: 'u_admin' }],
    createdBy: 'u_rajeev', createdAt: now,
  })
  db.events.push(
    { id: 'e1', at: new Date(Date.now() - 86400000 * 3).toISOString(), userId: 'u_rajeev', supplierId: 's_rajeev', entity: 'item', entityId: 'i_d2', text: 'Status → Ready' },
    { id: 'e2', at: new Date(Date.now() - 86400000 * 2).toISOString(), userId: 'u_rajeev', supplierId: 's_rajeev', entity: 'shipment', entityId: 'sh_demo1', text: 'Shipment SHIP-2026-01 marked as shipped' },
    { id: 'e3', at: new Date(Date.now() - 86400000).toISOString(), userId: 'u_rajeev', supplierId: 's_rajeev', entity: 'item', entityId: 'i_d3', text: 'Note: Washing takes a few days longer' },
  )
  return db
}
