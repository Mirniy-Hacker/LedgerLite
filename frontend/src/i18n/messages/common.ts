/** Words used on more than one screen: one place, one translation of each term. */
import { messages, plurals } from '@/i18n'

export const units = plurals({
  invoice: {
    uk: ['рахунок', 'рахунки', 'рахунків'],
    en: ['invoice', 'invoices'],
    ru: ['счёт', 'счёта', 'счетов'],
  },
  openInvoice: {
    uk: ['відкритий рахунок', 'відкриті рахунки', 'відкритих рахунків'],
    en: ['open invoice', 'open invoices'],
    ru: ['открытый счёт', 'открытых счёта', 'открытых счетов'],
  },
  payment: {
    uk: ['оплата', 'оплати', 'оплат'],
    en: ['payment', 'payments'],
    ru: ['платёж', 'платежа', 'платежей'],
  },
  client: {
    uk: ['клієнт', 'клієнти', 'клієнтів'],
    en: ['client', 'clients'],
    ru: ['клиент', 'клиента', 'клиентов'],
  },
  day: {
    uk: ['день', 'дні', 'днів'],
    en: ['day', 'days'],
    ru: ['день', 'дня', 'дней'],
  },
})

export const common = messages({
  // Things
  invoice: { uk: 'Рахунок', en: 'Invoice', ru: 'Счёт' },
  invoices: { uk: 'Рахунки', en: 'Invoices', ru: 'Счета' },
  client: { uk: 'Клієнт', en: 'Client', ru: 'Клиент' },
  clients: { uk: 'Клієнти', en: 'Clients', ru: 'Клиенты' },
  payments: { uk: 'Оплати', en: 'Payments', ru: 'Оплаты' },
  manager: { uk: 'Менеджер', en: 'Manager', ru: 'Менеджер' },
  managers: { uk: 'Менеджери', en: 'Managers', ru: 'Менеджеры' },
  allManagers: { uk: 'Усі менеджери', en: 'All managers', ru: 'Все менеджеры' },
  history: { uk: 'Історія', en: 'History', ru: 'История' },
  details: { uk: 'Відомості', en: 'Details', ru: 'Сведения' },
  numberOf: { uk: '№ {number}', en: 'No. {number}', ru: '№ {number}' },
  invoiceNumber: { uk: 'Рахунок № {number}', en: 'Invoice No. {number}', ru: 'Счёт № {number}' },

  // Fields
  amount: { uk: 'Сума', en: 'Amount', ru: 'Сумма' },
  balance: { uk: 'Залишок', en: 'Balance', ru: 'Остаток' },
  paid: { uk: 'Оплачено', en: 'Paid', ru: 'Оплачено' },
  date: { uk: 'Дата', en: 'Date', ru: 'Дата' },
  method: { uk: 'Спосіб', en: 'Method', ru: 'Способ' },
  comment: { uk: 'Коментар', en: 'Comment', ru: 'Комментарий' },
  status: { uk: 'Статус', en: 'Status', ru: 'Статус' },
  payBy: { uk: 'Сплатити до', en: 'Due date', ru: 'Оплатить до' },
  phone: { uk: 'Телефон', en: 'Phone', ru: 'Телефон' },
  email: { uk: 'Пошта', en: 'Email', ru: 'Почта' },
  contactPerson: { uk: 'Контактна особа', en: 'Contact person', ru: 'Контактное лицо' },
  note: { uk: 'Нотатка', en: 'Note', ru: 'Заметка' },

  // Figures
  issued: { uk: 'Виставлено', en: 'Issued', ru: 'Выставлено' },
  received: { uk: 'Надійшло', en: 'Received', ru: 'Поступило' },
  issuedInYear: { uk: 'Виставлено за рік', en: 'Issued, 12 months', ru: 'Выставлено за год' },
  receivedInYear: { uk: 'Надійшло за рік', en: 'Received, 12 months', ru: 'Поступило за год' },
  debt: { uk: 'Борг', en: 'Debt', ru: 'Долг' },
  overdue: { uk: 'Прострочено', en: 'Overdue', ru: 'Просрочено' },
  debtByAge: { uk: 'Борг за строками', en: 'Debt by age', ru: 'Долг по срокам' },
  shareOfDebt: { uk: '{share}% боргу', en: '{share}% of debt', ru: '{share}% долга' },
  lastPayments: { uk: 'Останні оплати', en: 'Latest payments', ru: 'Последние оплаты' },
  clientSince: { uk: 'Клієнт з', en: 'Client since', ru: 'Клиент с' },

  // Actions
  newInvoice: { uk: 'Новий рахунок', en: 'New invoice', ru: 'Новый счёт' },
  newClient: { uk: 'Новий клієнт', en: 'New client', ru: 'Новый клиент' },
  recordPayment: { uk: 'Внести оплату', en: 'Record payment', ru: 'Внести оплату' },
  editInvoice: { uk: 'Змінити рахунок', en: 'Edit invoice', ru: 'Изменить счёт' },
  editClient: { uk: 'Змінити клієнта', en: 'Edit client', ru: 'Изменить клиента' },
  viewClient: { uk: 'Переглянути клієнта', en: 'View client', ru: 'Посмотреть клиента' },
  recordRefund: { uk: 'Оформити повернення', en: 'Record refund', ru: 'Оформить возврат' },
  call: { uk: 'Подзвонити', en: 'Call', ru: 'Позвонить' },
  callClient: {
    uk: 'Подзвонити: {client}, {phone}',
    en: 'Call {client}, {phone}',
    ru: 'Позвонить: {client}, {phone}',
  },
  save: { uk: 'Зберегти', en: 'Save', ru: 'Сохранить' },
  back: { uk: 'Назад', en: 'Back', ru: 'Назад' },
  close: { uk: 'Закрити', en: 'Close', ru: 'Закрыть' },
  select: { uk: 'Виберіть', en: 'Select', ru: 'Выберите' },

  // States
  loading: { uk: 'Завантаження', en: 'Loading', ru: 'Загрузка' },
  nothingFound: { uk: 'Нічого не знайдено', en: 'Nothing found', ru: 'Ничего не нашлось' },
  noInvoicesYet: { uk: 'Рахунків поки немає.', en: 'No invoices yet.', ru: 'Счетов пока нет.' },
  noPaymentsYet: { uk: 'Оплат ще не було.', en: 'No payments yet.', ru: 'Оплат ещё не было.' },
})

export const dates = messages({
  overdueBy: { uk: 'Прострочено на {days}', en: '{days} overdue', ru: 'Просрочен на {days}' },
  dueToday: { uk: 'Строк сьогодні', en: 'Due today', ru: 'Срок сегодня' },
  dueTomorrow: { uk: 'Строк завтра', en: 'Due tomorrow', ru: 'Срок завтра' },
  dueBy: { uk: 'До {date}', en: 'Due {date}', ru: 'До {date}' },
  dueIn: { uk: 'через {days}', en: 'in {days}', ru: 'через {days}' },
})

export const labels = messages({
  issued: { uk: 'Виставлений', en: 'Issued', ru: 'Выставлен' },
  awaiting: { uk: 'Чекаємо оплати', en: 'Awaiting payment', ru: 'Ждём оплаты' },
  partial: { uk: 'Частково оплачений', en: 'Partially paid', ru: 'Частично оплачен' },
  paid: { uk: 'Оплачений', en: 'Paid', ru: 'Оплачен' },
  refunded: { uk: 'Повернення', en: 'Refunded', ru: 'Возврат' },

  allStatuses: { uk: 'Усі статуси', en: 'All statuses', ru: 'Все статусы' },
  stateOpen: { uk: 'До сплати', en: 'Unpaid', ru: 'К оплате' },
  stateOverdue: { uk: 'Прострочені', en: 'Overdue', ru: 'Просрочены' },
  stateIssued: { uk: 'Виставлені', en: 'Issued', ru: 'Выставлены' },
  statePartial: { uk: 'Частково оплачені', en: 'Partially paid', ru: 'Частично оплачены' },
  statePaid: { uk: 'Оплачені', en: 'Paid', ru: 'Оплачены' },

  transfer: { uk: 'Переказ', en: 'Bank transfer', ru: 'Перевод' },
  card: { uk: 'Картка', en: 'Card', ru: 'Карта' },
  cash: { uk: 'Готівка', en: 'Cash', ru: 'Наличные' },
  other: { uk: 'Інше', en: 'Other', ru: 'Другое' },

  eventCreated: { uk: 'Рахунок створено', en: 'Invoice created', ru: 'Счёт создан' },
  eventUpdated: { uk: 'Рахунок змінено', en: 'Invoice edited', ru: 'Счёт изменён' },
  eventStatus: { uk: 'Статус змінено', en: 'Status changed', ru: 'Статус изменён' },
  eventPayment: { uk: 'Внесено оплату', en: 'Payment recorded', ru: 'Внесена оплата' },
  eventVoided: { uk: 'Оплату анульовано', en: 'Payment voided', ru: 'Оплата аннулирована' },
  eventRefunded: { uk: 'Оформлено повернення', en: 'Refund recorded', ru: 'Оформлен возврат' },
  eventRefundCancelled: {
    uk: 'Повернення скасовано',
    en: 'Refund cancelled',
    ru: 'Возврат отменён',
  },
  eventManager: {
    uk: 'Змінено відповідального',
    en: 'Manager changed',
    ru: 'Сменился ответственный',
  },

  notDue: { uk: 'Строк не настав', en: 'Not due yet', ru: 'Срок не наступил' },
  notDueShort: { uk: 'У строк', en: 'Not due', ru: 'В срок' },
  days1: { uk: '1–30 днів', en: '1–30 days', ru: '1–30 дней' },
  days1Short: { uk: '1–30 дн.', en: '1–30 d', ru: '1–30 дн.' },
  days31: { uk: '31–60 днів', en: '31–60 days', ru: '31–60 дней' },
  days31Short: { uk: '31–60 дн.', en: '31–60 d', ru: '31–60 дн.' },
  days61: { uk: 'Понад 60 днів', en: 'Over 60 days', ru: 'Больше 60 дней' },
  days61Short: { uk: '60+ дн.', en: '60+ d', ru: '60+ дн.' },
})
