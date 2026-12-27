/** The client list, a client's card and page, the client form and the client picker. */
import { messages } from '@/i18n'

export const clients = messages({
  // Sorting
  nameAsc: { uk: 'Назва, А–Я', en: 'Name, A–Z', ru: 'Название, А–Я' },
  nameDesc: { uk: 'Назва, Я–А', en: 'Name, Z–A', ru: 'Название, Я–А' },
  debtDesc: { uk: 'Більший борг', en: 'Highest debt', ru: 'Больший долг' },
  debtAsc: { uk: 'Менший борг', en: 'Lowest debt', ru: 'Меньший долг' },
  overdueDesc: { uk: 'Більше прострочення', en: 'Most overdue', ru: 'Большая просрочка' },
  overdueAsc: { uk: 'Менше прострочення', en: 'Least overdue', ru: 'Меньшая просрочка' },
  invoicesDesc: { uk: 'Більше рахунків', en: 'Most invoices', ru: 'Больше счетов' },
  invoicesAsc: { uk: 'Менше рахунків', en: 'Fewest invoices', ru: 'Меньше счетов' },

  // The list
  searchBy: {
    uk: 'Назва, контакт або телефон',
    en: 'Name, contact or phone',
    ru: 'Название, контакт или телефон',
  },
  noContact: { uk: 'Без контактної особи', en: 'No contact person', ru: 'Без контактного лица' },
  /** After the number of open invoices: "2 of 5". */
  ofTotal: { uk: 'з {total}', en: 'of {total}', ru: 'из {total}' },
  noDebt: { uk: 'Боргів немає', en: 'No debt', ru: 'Долгов нет' },
  overdueAmount: { uk: 'прострочено {amount}', en: '{amount} overdue', ru: 'просрочено {amount}' },
  debtNotDue: { uk: 'у строк', en: 'not due', ru: 'в срок' },
  newInvoiceFor: {
    uk: 'Новий рахунок для {client}',
    en: 'New invoice for {client}',
    ru: 'Новый счёт для {client}',
  },
  nobodyFound: { uk: 'Нікого не знайдено', en: 'No clients found', ru: 'Никого не нашлось' },
  nobodyFoundNote: {
    uk: 'Перевірте запит або виберіть іншого менеджера.',
    en: 'Check the search or select another manager.',
    ru: 'Проверьте запрос или выберите другого менеджера.',
  },
  noClientsYet: { uk: 'Клієнтів поки немає', en: 'No clients yet', ru: 'Клиентов пока нет' },
  addFirst: {
    uk: 'Додати першого клієнта',
    en: 'Add the first client',
    ru: 'Добавить первого клиента',
  },

  // Card and page
  about: { uk: 'Відомості про клієнта', en: 'Client details', ru: 'Подробности о клиенте' },
  copyContacts: { uk: 'Скопіювати контакти', en: 'Copy contacts', ru: 'Скопировать контакты' },
  call: { uk: 'Подзвонити', en: 'Call', ru: 'Позвонить' },
  callPhone: { uk: 'Подзвонити: {phone}', en: 'Call {phone}', ru: 'Позвонить: {phone}' },
  nothingOverdue: { uk: 'усе в строк', en: 'nothing overdue', ru: 'всё в срок' },
  allClosed: {
    uk: 'Усі рахунки цього клієнта закриті.',
    en: 'All invoices of this client are closed.',
    ru: 'Все счета этого клиента закрыты.',
  },
  closedInvoices: { uk: 'Закриті рахунки', en: 'Closed invoices', ru: 'Закрытые счета' },
  showClosed: {
    uk: 'Показати закриті: {closed}',
    en: 'Show closed: {closed}',
    ru: 'Показать закрытые: {closed}',
  },
  yearTrend: { uk: 'Динаміка за рік', en: '12-month trend', ru: 'Динамика за год' },
  halfYearTrend: { uk: 'Динаміка за пів року', en: '6-month trend', ru: 'Динамика за полгода' },
  discipline: {
    uk: 'Платіжна дисципліна',
    en: 'Payment behaviour',
    ru: 'Платёжная дисциплина',
  },
  forYear: { uk: 'за рік', en: '12 months', ru: 'за год' },
  onTime: { uk: 'Вчасно', en: 'On time', ru: 'В срок' },
  late: { uk: 'Із запізненням', en: 'Late', ru: 'С опозданием' },
  averageDelay: {
    uk: 'Запізнюється в середньому на {days}',
    en: '{days} late on average',
    ru: 'Опаздывает в среднем на {days}',
  },

  // The form
  name: { uk: 'Компанія або ім’я', en: 'Company or name', ru: 'Компания или имя' },
  enterName: {
    uk: 'Введіть назву або ім’я',
    en: 'Enter a company or name',
    ru: 'Введите название или имя',
  },
  responsible: {
    uk: 'Відповідальний менеджер',
    en: 'Responsible manager',
    ru: 'Ответственный менеджер',
  },
  selectResponsible: {
    uk: 'Виберіть відповідального',
    en: 'Select the responsible manager',
    ru: 'Выберите ответственного',
  },
  managerChangeNote: {
    uk: 'Разом із клієнтом перейдуть усі його рахунки та оплати.',
    en: 'All of the client’s invoices and payments will move too.',
    ru: 'Вместе с клиентом перейдут все его счета и оплаты.',
  },
  notePlaceholder: {
    uk: 'Наприклад, як і коли клієнт зазвичай платить',
    en: 'For example, how and when the client usually pays',
    ru: 'Например, как и когда клиент обычно платит',
  },
  add: { uk: 'Додати клієнта', en: 'Add client', ru: 'Добавить клиента' },
  saved: { uk: 'Зміни збережено', en: 'Changes saved', ru: 'Изменения сохранены' },
  added: {
    uk: 'Клієнта «{name}» додано',
    en: 'Client “{name}” added',
    ru: 'Клиент «{name}» добавлен',
  },

  // The picker
  selectClient: { uk: 'Виберіть клієнта', en: 'Select a client', ru: 'Выберите клиента' },
  findClient: { uk: 'Знайти клієнта', en: 'Find a client', ru: 'Найти клиента' },
  pickerSearchBy: {
    uk: 'Назва, телефон або пошта',
    en: 'Name, phone or email',
    ru: 'Название, телефон или почта',
  },
  searching: { uk: 'Шукаємо…', en: 'Searching…', ru: 'Ищем…' },
  notFound: { uk: 'Клієнтів не знайдено', en: 'No clients found', ru: 'Клиенты не найдены' },
  firstShown: {
    uk: 'Показано перші {shown}. Уточніть пошук.',
    en: 'Showing the first {shown}. Refine your search.',
    ru: 'Показаны первые {shown}. Уточните поиск.',
  },
})
