/** Operations: menus, the forms they open, and what they answer. */
import { messages } from '@/i18n'

export const forms = messages({
  // Invoice
  responsibleManager: {
    uk: 'Відповідальний менеджер',
    en: 'Responsible manager',
    ru: 'Ответственный менеджер',
  },
  managerByClient: {
    uk: 'Будь-який, визначиться за клієнтом',
    en: 'Any, follows the client',
    ru: 'Любой, определится по клиенту',
  },
  invoiceFor: { uk: 'За що рахунок', en: 'What the invoice is for', ru: 'За что счёт' },
  invoiceForExample: {
    uk: 'Наприклад, підтримка сайту за січень',
    en: 'E.g. website support for January',
    ru: 'Например, поддержка сайта за январь',
  },
  amountExample: { uk: '0,00', en: '0.00', ru: '0,00' },
  invoiceDate: { uk: 'Дата рахунку', en: 'Invoice date', ru: 'Дата счёта' },
  alreadySent: {
    uk: 'Уже надіслано, чекаємо оплати',
    en: 'Already sent, awaiting payment',
    ru: 'Счёт уже у клиента, ждём оплаты',
  },
  createInvoice: { uk: 'Створити рахунок', en: 'Create invoice', ru: 'Создать счёт' },
  invoiceCreated: {
    uk: 'Рахунок № {number} створено',
    en: 'Invoice No. {number} created',
    ru: 'Счёт № {number} создан',
  },
  invoiceUpdated: { uk: 'Рахунок оновлено', en: 'Invoice updated', ru: 'Счёт обновлён' },

  // Payment
  paymentAmount: { uk: 'Сума оплати', en: 'Payment amount', ru: 'Сумма оплаты' },
  fullBalance: { uk: 'Увесь залишок', en: 'Full balance', ru: 'Весь остаток' },
  half: { uk: 'Половина', en: 'Half', ru: 'Половина' },
  willBePaid: {
    uk: 'Рахунок буде оплачено повністю',
    en: 'The invoice will be paid in full',
    ru: 'Счёт будет оплачен полностью',
  },
  willRemain: {
    uk: 'Після оплати залишиться {amount}',
    en: '{amount} left after this payment',
    ru: 'После оплаты останется {amount}',
  },
  optional: { uk: 'Необов’язково', en: 'Optional', ru: 'Необязательно' },
  recordAnother: {
    uk: 'Так, внести ще одну',
    en: 'Yes, record another',
    ru: 'Да, внести ещё одну',
  },
  paymentRecorded: {
    uk: 'Оплату {amount} внесено',
    en: 'Payment of {amount} recorded',
    ru: 'Оплата {amount} внесена',
  },
  paidInFull: {
    uk: 'Рахунок № {number} оплачено повністю',
    en: 'Invoice No. {number} is paid in full',
    ru: 'Счёт № {number} оплачен полностью',
  },
  invoiceBalance: {
    uk: 'Залишок за рахунком: {amount}',
    en: 'Invoice balance: {amount}',
    ru: 'Остаток по счёту: {amount}',
  },

  // Reason
  reason: { uk: 'Причина', en: 'Reason', ru: 'Причина' },

  // Errors
  selectClient: { uk: 'Виберіть клієнта', en: 'Select a client', ru: 'Выберите клиента' },
  enterInvoiceFor: {
    uk: 'Вкажіть, за що рахунок',
    en: 'Enter what the invoice is for',
    ru: 'Укажите, за что счёт',
  },
  invalidInvoiceAmount: {
    uk: 'Введіть суму, більшу за нуль, наприклад 12 500',
    en: 'Enter an amount above zero, for example 12,500',
    ru: 'Введите сумму больше нуля, например 12 500',
  },
  invalidPaymentAmount: {
    uk: 'Введіть суму, більшу за нуль, наприклад 1500,50',
    en: 'Enter an amount above zero, for example 1500.50',
    ru: 'Введите сумму больше нуля, например 1500,50',
  },
  belowPaid: {
    uk: 'Уже оплачено {amount}, сума не може бути меншою',
    en: '{amount} is already paid, the amount cannot be lower',
    ru: 'Уже оплачено {amount}, сумма не может быть меньше',
  },
  aboveBalance: {
    uk: 'Більше за залишок: {amount}',
    en: 'More than the balance: {amount}',
    ru: 'Больше остатка: {amount}',
  },
  enterDate: { uk: 'Вкажіть дату', en: 'Enter the date', ru: 'Укажите дату' },
  enterDueDate: { uk: 'Вкажіть строк', en: 'Enter the due date', ru: 'Укажите срок' },
  beforeInvoiceDate: {
    uk: 'Раніше за дату рахунку',
    en: 'Before the invoice date',
    ru: 'Раньше даты счёта',
  },
  futureDate: {
    uk: 'Дата ще не настала',
    en: 'The date is in the future',
    ru: 'Дата ещё не наступила',
  },
  enterReason: { uk: 'Вкажіть причину', en: 'Enter the reason', ru: 'Укажите причину' },
})

export const actions = messages({
  // Menus
  invoiceActions: { uk: 'Дії з рахунком', en: 'Invoice actions', ru: 'Действия со счётом' },
  invoiceActionsFor: {
    uk: 'Дії з рахунком № {number}',
    en: 'Actions for invoice No. {number}',
    ru: 'Действия со счётом № {number}',
  },
  clientActions: { uk: 'Дії з клієнтом', en: 'Client actions', ru: 'Действия с клиентом' },
  clientActionsFor: {
    uk: 'Дії з клієнтом {name}',
    en: 'Actions for client {name}',
    ru: 'Действия с клиентом {name}',
  },
  viewInvoice: { uk: 'Переглянути рахунок', en: 'View invoice', ru: 'Посмотреть счёт' },
  sentAwaiting: {
    uk: 'Надіслано, чекаємо оплати',
    en: 'Sent, awaiting payment',
    ru: 'Отправлен, ждём оплаты',
  },
  backToIssued: {
    uk: 'Повернути у «Виставлений»',
    en: 'Move back to “Issued”',
    ru: 'Вернуть в «Выставлен»',
  },
  copyNumber: { uk: 'Скопіювати номер', en: 'Copy number', ru: 'Скопировать номер' },
  copyPhone: { uk: 'Скопіювати телефон', en: 'Copy phone', ru: 'Скопировать телефон' },
  openInvoicePage: {
    uk: 'Відкрити сторінку рахунку',
    en: 'Open invoice page',
    ru: 'Открыть страницу счёта',
  },
  openClientPage: {
    uk: 'Відкрити сторінку клієнта',
    en: 'Open client page',
    ru: 'Открыть страницу клиента',
  },
  cancelRefund: { uk: 'Скасувати повернення', en: 'Cancel refund', ru: 'Отменить возврат' },

  // Refund
  refundNote: {
    uk: 'Це позначка в обліку: гроші клієнту потрібно повернути окремо, через банк або касу. Рахунок закриється й зникне із заборгованості, а історія оплат збережеться.',
    en: 'This only updates the records: return the money to the client separately, by bank transfer or in cash. The invoice will be closed and removed from debts, and its payment history will be kept.',
    ru: 'Это отметка в учёте: деньги клиенту нужно вернуть отдельно, через банк или кассу. Счёт закроется и уйдёт из задолженностей, а история оплат сохранится.',
  },
  refundExample: {
    uk: 'Наприклад, клієнт відмовився від послуги',
    en: 'E.g. the client cancelled the service',
    ru: 'Например, клиент отказался от услуги',
  },
  refundOf: {
    uk: 'Оформити повернення на {amount}',
    en: 'Record refund of {amount}',
    ru: 'Оформить возврат на {amount}',
  },

  // Voiding a payment
  voidPayment: { uk: 'Анулювати оплату', en: 'Void payment', ru: 'Аннулировать оплату' },
  voidNote: {
    uk: 'Оплата {amount} від {date} більше не враховуватиметься, але залишиться в історії з позначкою.',
    en: 'The payment of {amount} made on {date} will no longer count, but will stay in the history, marked as voided.',
    ru: 'Оплата {amount} от {date} перестанет учитываться, но останется в истории с пометкой.',
  },
  voidExample: {
    uk: 'Наприклад, внесено двічі',
    en: 'E.g. recorded twice',
    ru: 'Например, внесена дважды',
  },
  void: { uk: 'Анулювати', en: 'Void', ru: 'Аннулировать' },

  // Notifications
  markedAwaiting: {
    uk: 'Позначено: чекаємо оплати',
    en: 'Marked as awaiting payment',
    ru: 'Отмечено: ждём оплаты',
  },
  refundRecorded: { uk: 'Повернення оформлено', en: 'Refund recorded', ru: 'Возврат оформлен' },
  balanceUpdated: { uk: 'Залишок оновлено', en: 'Balance updated', ru: 'Остаток пересчитан' },
  copied: { uk: 'Скопійовано: {text}', en: 'Copied: {text}', ru: 'Скопировано: {text}' },
  contactsCopied: { uk: 'Контакти скопійовано', en: 'Contacts copied', ru: 'Контакты скопированы' },
  copyFailed: { uk: 'Не вдалося скопіювати', en: 'Could not copy', ru: 'Не удалось скопировать' },
  failed: {
    uk: 'Не вдалося. Спробуйте ще раз.',
    en: 'That did not work. Please try again.',
    ru: 'Не получилось. Повторите попытку.',
  },
})
