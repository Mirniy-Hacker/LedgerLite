import type { AgingCode, EventKind, InvoiceState, InvoiceStatus, PaymentMethod } from '@/api/types'
import { type Message, t } from '@/i18n'
import { labels } from '@/i18n/messages/common'

/** Texts stay untranslated here and go through t() where they are shown. */

export const STATUS: Record<InvoiceStatus, { label: Message; tone: string }> = {
  issued: { label: labels.issued, tone: 'bg-neutral-tone-soft text-neutral-tone' },
  awaiting: { label: labels.awaiting, tone: 'bg-info-tone-soft text-info-tone' },
  partial: { label: labels.partial, tone: 'bg-warning-tone-soft text-warning-tone' },
  paid: { label: labels.paid, tone: 'bg-success-tone-soft text-success-tone' },
  refunded: { label: labels.refunded, tone: 'bg-refund-tone-soft text-refund-tone' },
}

export const METHODS: PaymentMethod[] = ['transfer', 'card', 'cash', 'other']

export const methodLabel = (id: PaymentMethod) => t(labels[id])

export const EVENTS: Record<EventKind, Message> = {
  created: labels.eventCreated,
  updated: labels.eventUpdated,
  status_changed: labels.eventStatus,
  payment_added: labels.eventPayment,
  payment_voided: labels.eventVoided,
  refunded: labels.eventRefunded,
  refund_cancelled: labels.eventRefundCancelled,
  manager_changed: labels.eventManager,
}

export const AGING: Record<AgingCode, { label: Message; short: Message; color: string }> = {
  not_due: { label: labels.notDue, short: labels.notDueShort, color: 'var(--aging-0)' },
  d1_30: { label: labels.days1, short: labels.days1Short, color: 'var(--aging-1)' },
  d31_60: { label: labels.days31, short: labels.days31Short, color: 'var(--aging-2)' },
  d61_plus: { label: labels.days61, short: labels.days61Short, color: 'var(--aging-3)' },
}

export function agingOf(daysOverdue: number): AgingCode {
  if (daysOverdue <= 0) return 'not_due'
  if (daysOverdue <= 30) return 'd1_30'
  return daysOverdue <= 60 ? 'd31_60' : 'd61_plus'
}

export const INVOICE_STATES: { id: InvoiceState; label: Message }[] = [
  { id: '', label: labels.allStatuses },
  { id: 'open', label: labels.stateOpen },
  { id: 'overdue', label: labels.stateOverdue },
  { id: 'issued', label: labels.stateIssued },
  { id: 'awaiting', label: labels.awaiting },
  { id: 'partial', label: labels.statePartial },
  { id: 'paid', label: labels.statePaid },
  { id: 'refunded', label: labels.refunded },
]
