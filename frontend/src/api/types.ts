/** Mirrors backend/crm/serializers.py. Money travels as decimal strings. */

export type Role = 'manager' | 'owner'
export type InvoiceStatus = 'issued' | 'awaiting' | 'partial' | 'paid' | 'refunded'
export type InvoiceState = '' | 'open' | 'closed' | 'overdue' | InvoiceStatus
export type PaymentMethod = 'transfer' | 'card' | 'cash' | 'other'
export type AgingCode = 'not_due' | 'd1_30' | 'd31_60' | 'd61_plus'

export interface User {
  id: number
  username: string
  name: string
  role: Role
}

export interface Session {
  user: User | null
  currency: string
}

export interface Manager {
  id: number
  name: string
  is_active: boolean
}

export interface ClientBrief {
  id: number
  name: string
  contact_person: string
  phone: string
}

export interface Client extends ClientBrief {
  email: string
  note: string
  manager: Manager
  outstanding: string
  overdue: string
  invoices_count: number
  open_invoices_count: number
  created_at: string
}

export interface Invoice {
  id: number
  number: string
  title: string
  client: ClientBrief
  manager: Manager
  amount: string
  paid_amount: string
  balance: string
  status: InvoiceStatus
  issued_on: string
  due_on: string
  days_overdue: number
}

export interface Payment {
  id: number
  amount: string
  paid_on: string
  method: PaymentMethod
  note: string
  created_by: string
  created_at: string
  voided_at: string | null
  voided_by: string | null
  void_reason: string
}

export type EventKind =
  | 'created'
  | 'updated'
  | 'status_changed'
  | 'payment_added'
  | 'payment_voided'
  | 'refunded'
  | 'refund_cancelled'
  | 'manager_changed'

export interface InvoiceEvent {
  id: number
  kind: EventKind
  actor: string
  from_status: InvoiceStatus | ''
  to_status: InvoiceStatus
  amount: string | null
  comment: string
  created_at: string
}

export interface InvoiceDetail extends Invoice {
  created_at: string
  payments: Payment[]
  events: InvoiceEvent[]
}

export interface DebtRow {
  client: ClientBrief
  manager: Manager
  outstanding: string
  overdue: string
  max_days_overdue: number
  invoices: Invoice[]
}

export interface DebtsReport {
  summary: {
    outstanding: string
    overdue: string
    received_this_month: string
    clients_count: number
    overdue_clients_count: number
    invoices_count: number
    aging: Aging
  }
  clients: DebtRow[]
}

export interface Page<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface PeriodTotal {
  amount: string
  count: number
}

export interface TeamRow {
  manager: Manager
  clients: number
  issued: string
  received: string
  outstanding: string
  overdue: string
}

export interface RecentPayment {
  id: number
  amount: string
  paid_on: string
  method: PaymentMethod
  invoice: number
  number: string
  client: string
}

export interface MonthTotals {
  month: string
  issued: string
  received: string
}

export type Aging = { code: AgingCode; amount: string; invoices: number }[]

export interface Analytics {
  since: string
  until: string
  issued: PeriodTotal
  received: PeriodTotal
  debt: {
    outstanding: string
    invoices: number
    clients: number
    overdue: string
    overdue_invoices: number
    overdue_clients: number
  }
  months: MonthTotals[]
  aging: Aging
  /** Only the owner compares managers; absent for everyone else. */
  managers?: TeamRow[]
  recent_payments: RecentPayment[]
  /** Payments against due dates; only when the figures are about one client. */
  discipline?: { payments: number; on_time: number; average_delay: number }
}
