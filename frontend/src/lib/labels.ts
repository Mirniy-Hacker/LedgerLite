import type { AgingCode, EventKind, InvoiceState, InvoiceStatus, PaymentMethod } from '@/api/types'

export const STATUS: Record<InvoiceStatus, { label: string; tone: string }> = {
  issued: { label: 'Выставлен', tone: 'bg-neutral-tone-soft text-neutral-tone' },
  awaiting: { label: 'Ждём оплаты', tone: 'bg-info-tone-soft text-info-tone' },
  partial: { label: 'Частично оплачен', tone: 'bg-warning-tone-soft text-warning-tone' },
  paid: { label: 'Оплачен', tone: 'bg-success-tone-soft text-success-tone' },
  refunded: { label: 'Возврат', tone: 'bg-refund-tone-soft text-refund-tone' },
}

export const METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'transfer', label: 'Перевод' },
  { id: 'card', label: 'Карта' },
  { id: 'cash', label: 'Наличные' },
  { id: 'other', label: 'Другое' },
]

export const methodLabel = (id: PaymentMethod) => METHODS.find((m) => m.id === id)?.label ?? id

export const EVENTS: Record<EventKind, string> = {
  created: 'Счёт создан',
  updated: 'Счёт изменён',
  status_changed: 'Статус изменён',
  payment_added: 'Внесена оплата',
  payment_voided: 'Оплата аннулирована',
  refunded: 'Оформлен возврат',
  refund_cancelled: 'Возврат отменён',
  manager_changed: 'Сменился ответственный',
}

export const AGING: Record<AgingCode, { label: string; short: string; color: string }> = {
  not_due: { label: 'Срок не наступил', short: 'В срок', color: 'var(--aging-0)' },
  d1_30: { label: '1–30 дней', short: '1–30 дней', color: 'var(--aging-1)' },
  d31_60: { label: '31–60 дней', short: '31–60 дней', color: 'var(--aging-2)' },
  d61_plus: { label: 'Больше 60 дней', short: '60+ дней', color: 'var(--aging-3)' },
}

export function agingOf(daysOverdue: number): AgingCode {
  if (daysOverdue <= 0) return 'not_due'
  if (daysOverdue <= 30) return 'd1_30'
  return daysOverdue <= 60 ? 'd31_60' : 'd61_plus'
}

export const INVOICE_STATES: { id: InvoiceState; label: string }[] = [
  { id: '', label: 'Все статусы' },
  { id: 'open', label: 'К оплате' },
  { id: 'overdue', label: 'Просрочены' },
  { id: 'issued', label: 'Выставлены' },
  { id: 'awaiting', label: 'Ждём оплаты' },
  { id: 'partial', label: 'Частично оплачены' },
  { id: 'paid', label: 'Оплачены' },
  { id: 'refunded', label: 'Возврат' },
]
