/** Lists of invoices and the debts report. */
import { messages } from '@/i18n'

export const invoiceList = messages({
  // Sorting
  newest: { uk: 'Спочатку нові', en: 'Newest first', ru: 'Сначала новые' },
  oldest: { uk: 'Спочатку старі', en: 'Oldest first', ru: 'Сначала старые' },
  dueSoonest: { uk: 'Найближчий строк', en: 'Due soonest', ru: 'Ближайший срок' },
  dueLatest: { uk: 'Найдальший строк', en: 'Due latest', ru: 'Дальний срок' },
  largestBalance: { uk: 'Більший залишок', en: 'Largest balance', ru: 'Больший остаток' },
  smallestBalance: { uk: 'Менший залишок', en: 'Smallest balance', ru: 'Меньший остаток' },
  largestAmount: { uk: 'Більша сума', en: 'Largest amount', ru: 'Большая сумма' },
  smallestAmount: { uk: 'Менша сума', en: 'Smallest amount', ru: 'Меньшая сумма' },
  clientAz: { uk: 'Клієнт, А–Я', en: 'Client, A–Z', ru: 'Клиент, А–Я' },
  clientZa: { uk: 'Клієнт, Я–А', en: 'Client, Z–A', ru: 'Клиент, Я–А' },

  // Search, filter and empty list
  search: {
    uk: 'Клієнт, номер або призначення',
    en: 'Client, number or description',
    ru: 'Клиент, номер или назначение',
  },
  invoiceStatus: { uk: 'Статус рахунку', en: 'Invoice status', ru: 'Статус счёта' },
  empty: { uk: 'Рахунків поки немає', en: 'No invoices yet', ru: 'Счетов пока нет' },
  createFirst: {
    uk: 'Створити перший рахунок',
    en: 'Create the first invoice',
    ru: 'Создать первый счёт',
  },
  tryOther: {
    uk: 'Спробуйте інший статус або запит.',
    en: 'Try another status or search.',
    ru: 'Попробуйте другой статус или запрос.',
  },

  // Columns
  number: { uk: '№', en: 'No.', ru: '№' },
  description: { uk: 'Призначення', en: 'Description', ru: 'Назначение' },
  issuedOn: { uk: 'Виставлено', en: 'Issued', ru: 'Выставлен' },
  timeLeft: { uk: 'Строк', en: 'Time left', ru: 'До срока' },
  clientAndInvoice: { uk: 'Клієнт і рахунок', en: 'Client and invoice', ru: 'Клиент и счёт' },

  // Rows
  numberAndDate: {
    uk: '№ {number} · від {date}',
    en: 'No. {number} · issued {date}',
    ru: '№ {number} · от {date}',
  },
  ofAmount: { uk: 'з {amount}', en: 'of {amount}', ru: 'из {amount}' },
  pay: { uk: 'Оплата', en: 'Payment', ru: 'Оплата' },
  payInvoice: {
    uk: 'Внести оплату за рахунком № {number}',
    en: 'Record payment for invoice No. {number}',
    ru: 'Внести оплату по счёту № {number}',
  },
})

export const debts = messages({
  // Search, filter and sorting
  search: {
    uk: 'Клієнт, телефон або рахунок',
    en: 'Client, phone or invoice',
    ru: 'Клиент, телефон или счёт',
  },
  debtAge: { uk: 'Давність боргу', en: 'Debt age', ru: 'Давность долга' },
  anyAge: { uk: 'Будь-яка давність', en: 'Any age', ru: 'Любая давность' },
  sortAge: { uk: 'Давність прострочення', en: 'Days overdue', ru: 'Давность просрочки' },
  sortSum: { uk: 'Сума боргу', en: 'Debt amount', ru: 'Сумма долга' },
  expandAll: {
    uk: 'Розгорнути всіх клієнтів',
    en: 'Expand all clients',
    ru: 'Развернуть всех клиентов',
  },
  collapseAll: {
    uk: 'Згорнути всіх клієнтів',
    en: 'Collapse all clients',
    ru: 'Свернуть всех клиентов',
  },

  // Summary
  total: { uk: 'Загальний борг', en: 'Total debt', ru: 'Общий долг' },
  thisMonth: { uk: 'з початку місяця', en: 'this month', ru: 'с начала месяца' },
  showByAge: {
    uk: 'Показати рахунки за строком прострочення',
    en: 'Show invoices by days overdue',
    ru: 'Показать счета по сроку просрочки',
  },

  // Clients and their invoices
  byClient: {
    uk: 'Заборгованість за клієнтами',
    en: 'Debts by client',
    ru: 'Задолженности по клиентам',
  },
  clientAndInvoices: {
    uk: 'Клієнт і рахунки',
    en: 'Client and invoices',
    ru: 'Клиент и счета',
  },
  invoicesOf: {
    uk: 'Рахунки клієнта {client}',
    en: 'Invoices of {client}',
    ru: 'Счета клиента {client}',
  },
  managedBy: { uk: 'веде {name}', en: 'managed by {name}', ru: 'ведёт {name}' },
  overdueFor: { uk: 'затримка {days}', en: '{days} overdue', ru: 'просрочка {days}' },
  notOverdue: { uk: 'без прострочення', en: 'not overdue', ru: 'без просрочки' },
  callNumber: { uk: 'Подзвонити {phone}', en: 'Call {phone}', ru: 'Позвонить {phone}' },

  // Nothing to show
  empty: { uk: 'Боргів немає', en: 'No debts', ru: 'Долгов нет' },
  checkSearch: {
    uk: 'Перевірте запит або скиньте фільтри.',
    en: 'Check your search or reset the filters.',
    ru: 'Проверьте запрос или сбросьте фильтры.',
  },
  emptyAge: {
    uk: 'У цій групі не залишилося неоплачених рахунків.',
    en: 'No unpaid invoices left in this group.',
    ru: 'В этой группе не осталось неоплаченных счетов.',
  },
  allPaid: {
    uk: 'Усі виставлені рахунки оплачено.',
    en: 'All issued invoices are paid.',
    ru: 'Все выставленные счета оплачены.',
  },
})
