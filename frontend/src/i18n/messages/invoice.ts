/** The invoice card (page and side panel), its payments and history. */
import { messages } from '@/i18n'

export const invoiceCard = messages({
  // State
  left: { uk: 'Залишилося', en: 'Left to pay', ru: 'Осталось' },
  refundedOn: { uk: 'Сума повернення', en: 'Refunded amount', ru: 'Возврат оформлен на' },
  paidInFull: { uk: 'Оплачено повністю', en: 'Paid in full', ru: 'Оплачено полностью' },
  paidOf: {
    uk: 'Оплачено {paid} з {amount}',
    en: 'Paid {paid} of {amount}',
    ru: 'Оплачено {paid} из {amount}',
  },
  shareOfAmount: { uk: '{share}% суми', en: '{share}% of total', ru: '{share}% суммы' },
  invoiceAmount: { uk: 'Сума рахунку', en: 'Invoice amount', ru: 'Сумма счёта' },
  issuedOn: { uk: 'виставлено {date}', en: 'issued {date}', ru: 'выставлен {date}' },
  due: { uk: 'Строк {date}', en: 'Due {date}', ru: 'Срок {date}' },
  details: { uk: 'Відомості про рахунок', en: 'Invoice details', ru: 'Подробности счёта' },
  markSent: { uk: 'Позначити надісланим', en: 'Mark as sent', ru: 'Отметить отправку' },

  // Payments
  payoff: { uk: 'Погашення', en: 'Payment progress', ru: 'Погашение' },
  balanceByDay: { uk: 'залишок за днями', en: 'balance by day', ru: 'остаток по дням' },
  dateAndMethod: { uk: 'Дата і спосіб', en: 'Date and method', ru: 'Дата и способ' },
  recordedBy: { uk: 'Хто вніс', en: 'Recorded by', ru: 'Внёс' },
  balanceAfter: { uk: 'Залишок після', en: 'Balance after', ru: 'Остаток после' },
  closed: { uk: 'закритий', en: 'closed', ru: 'закрыт' },
  invoiceClosed: { uk: 'рахунок закритий', en: 'invoice closed', ru: 'счёт закрыт' },
  restOf: { uk: 'залишок {balance}', en: 'balance {balance}', ru: 'остаток {balance}' },
  voided: {
    uk: 'Анульовано: {reason} ({author})',
    en: 'Voided: {reason} ({author})',
    ru: 'Аннулирована: {reason} ({author})',
  },
  voidPayment: {
    uk: 'Анулювати оплату {amount}',
    en: 'Void payment of {amount}',
    ru: 'Аннулировать оплату {amount}',
  },
  noPayments: {
    uk: 'Оплат ще не було. Їх можна приймати частинами: залишок і статус оновляться автоматично.',
    en: 'No payments yet. You can take them in parts: the balance and status are updated automatically.',
    ru: 'Оплат ещё не было. Принимайте их частями: остаток и статус пересчитаются сами.',
  },

  // Client
  clientDebt: { uk: 'Увесь борг клієнта', en: 'Client’s total debt', ru: 'Весь долг клиента' },
  ofItOverdue: { uk: 'З нього прострочено', en: 'Of which overdue', ru: 'Из него просрочено' },
  otherUnpaid: {
    uk: 'Інші неоплачені рахунки',
    en: 'Other unpaid invoices',
    ru: 'Другие неоплаченные счета',
  },
  otherUnpaidOfClient: {
    uk: 'Інші неоплачені рахунки клієнта',
    en: 'Client’s other unpaid invoices',
    ru: 'Другие неоплаченные счета клиента',
  },
})
