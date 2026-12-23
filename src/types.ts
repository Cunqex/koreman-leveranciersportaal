// Shared data model. Mirrors supabase/schema.sql so the local store can be
// swapped for Supabase without touching the pages.

export type Role = 'admin' | 'supplier'

export interface User {
  id: string
  username: string
  name: string
  email?: string
  role: Role
  supplierId?: string | null
  salt: string
  passwordHash: string
  active: boolean
  createdAt: string
}

export interface Supplier {
  id: string
  name: string
  contactName?: string
  email?: string
  phone?: string
  address?: string
  country?: string
  currency: string
  paymentTermsDays: number
  /** false = supplier from the stock system without orders or logins in the portal */
  inPortal?: boolean
  createdAt: string
}

export interface Order {
  id: string
  number: string
  supplierId: string
  orderDate: string
  requiredBy?: string
  notes?: string
  kind?: 'order' | 'proposal' // proposal = new design suggested by the supplier
  /** Purchase order made in the Koreman stock system: details are changed there, not in the portal. */
  managed?: boolean
  /** Concept purchase order that Koreman forwarded to the portal: not placed yet, waiting for CADs. */
  draft?: boolean
  createdBy: string
  createdAt: string
}

export type ItemKind = 'rug' | 'sample' | 'other'
export type ItemStatus =
  | 'new'
  | 'confirmed'
  | 'in_production'
  | 'ready'
  | 'shipped'
  | 'delivered'
  | 'on_hold'
  | 'cancelled'
export type PricingUnit = 'piece' | 'm2'

export interface Item {
  id: string
  orderId: string
  supplierId: string
  lineNo: number
  kind: ItemKind
  design: string
  quality?: string
  /** Material, e.g. "Tencel" or "100% Wool" */
  composition?: string
  color?: string
  shape?: 'rectangle' | 'round' | 'oval' | 'custom'
  /** Shape as written on the purchase order, e.g. "Kidney Right" */
  shapeText?: string
  widthCm?: number
  lengthCm?: number
  quantity: number
  pricingUnit: PricingUnit
  unitPrice?: number
  customerReference?: string
  /** Line text from the purchase order in the stock system */
  description?: string
  /** Line of a stock-system purchase order: design, size and price are changed there, not in the portal. */
  managed?: boolean
  koremanNote?: string
  supplierNote?: string
  status: ItemStatus
  confirmedDate?: string
  productionStartDate?: string
  expectedReadyDate?: string
  readyDate?: string
  shipmentId?: string | null
  packageNo?: string
  netWeightKg?: number
  grossWeightKg?: number
  photos?: Photo[]
  /** Conversation between the supplier and Koreman about this item */
  messages?: Message[]
  /** Items created by a supplier need Koreman's approval. Undefined = created by Koreman. */
  approval?: 'pending' | 'approved' | 'rejected'
  /** Line of a purchase order that is not placed yet (Koreman waits for the CAD). */
  preOrder?: boolean
  /** State of the CAD (design drawing): requested by Koreman, waiting for approval, approved or rejected. */
  cad?: CadState
  createdBy?: string
  updatedAt: string
}

export type CadState = 'requested' | 'pending' | 'approved' | 'rejected' | 'notNeeded'

export interface Message {
  id: string
  at: string
  by: string
  text: string
  /** read by the other side */
  read?: boolean
}

export interface Photo {
  id: string
  url: string // data URL locally; Supabase Storage URL later
  at: string
  by: string
  caption?: string
  /** 'cad' = design drawing that Koreman approves or rejects */
  kind?: 'cad'
  cadStatus?: 'pending' | 'approved' | 'rejected'
  cadNote?: string
}

export type ShipmentStatus = 'preparing' | 'shipped' | 'arrived'
export type ShipmentMethod = 'sea' | 'air' | 'courier' | 'road'

export interface Shipment {
  id: string
  supplierId: string
  reference: string
  method: ShipmentMethod
  carrier?: string
  trackingNumber?: string
  status: ShipmentStatus
  departureDate?: string
  etaDate?: string
  arrivedDate?: string
  notes?: string
  createdBy: string
  createdAt: string
}

export interface InvoiceLine {
  id: string
  itemId?: string | null
  description: string
  quantity: number
  unitPrice: number
}

export interface Payment {
  id: string
  date: string
  amount: number
  reference?: string
  createdBy: string
}

export interface Invoice {
  id: string
  supplierId: string
  number: string
  date: string
  dueDate?: string
  currency: string
  shipmentId?: string | null
  notes?: string
  lines: InvoiceLine[]
  payments: Payment[]
  createdBy: string
  createdAt: string
}

export interface ActivityEvent {
  id: string
  at: string
  userId: string
  supplierId?: string | null
  entity: 'item' | 'order' | 'shipment' | 'invoice' | 'supplier' | 'user'
  entityId: string
  text: string
}

export interface Database {
  version: number
  users: User[]
  suppliers: Supplier[]
  orders: Order[]
  items: Item[]
  shipments: Shipment[]
  invoices: Invoice[]
  events: ActivityEvent[]
}

export type Session = { userId: string }
