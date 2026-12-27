/** The overview: figures, charts, the comparison of managers. */
import { messages, plurals } from '@/i18n'

/** After "у" in Ukrainian and Russian; English has a plain list: "5 invoices, 3 clients". */
export const fromClients = plurals({
  client: {
    uk: ['клієнта', 'клієнтів', 'клієнтів'],
    en: ['client', 'clients'],
    ru: ['клиента', 'клиентов', 'клиентов'],
  },
})

export const overview = messages({
  // Period
  period: { uk: 'Період', en: 'Period', ru: 'Период' },
  months3: { uk: '3 місяці', en: '3 months', ru: '3 месяца' },
  months6: { uk: '6 місяців', en: '6 months', ru: '6 месяцев' },
  months12: { uk: '12 місяців', en: '12 months', ru: '12 месяцев' },

  // Figures
  debt: { uk: 'Заборгованість', en: 'Debt', ru: 'Задолженность' },
  debtNote: {
    uk: '{invoices} у {clients}',
    en: '{invoices}, {clients}',
    ru: '{invoices} у {clients}',
  },
  overdueNote: {
    uk: '{share}% боргу, {clients}',
    en: '{share}% of debt, {clients}',
    ru: '{share}% долга, {clients}',
  },

  // Cards and their tabs; the short names are for phones
  figures: { uk: 'Показники', en: 'Key figures', ru: 'Показатели' },
  attention: { uk: 'Потребує уваги', en: 'Needs attention', ru: 'Требует внимания' },
  trend: { uk: 'Динаміка оплат', en: 'Payment trend', ru: 'Динамика оплат' },
  trendShort: { uk: 'Динаміка', en: 'Trend', ru: 'Динамика' },
  agingShort: { uk: 'Строки', en: 'Debt age', ru: 'Сроки' },
  toDebts: { uk: 'До боргів', en: 'View debts', ru: 'К долгам' },
  longOverdue: { uk: 'Давно прострочені', en: 'Longest overdue', ru: 'Давно просрочены' },
  noOverdue: {
    uk: 'Прострочених рахунків немає.',
    en: 'No overdue invoices.',
    ru: 'Просроченных счетов нет.',
  },
  all: { uk: 'Усі', en: 'All', ru: 'Все' },
  more: { uk: 'Ще', en: 'More', ru: 'Ещё' },

  // Charts
  byMonth: {
    uk: 'Виставлено та надійшло помісячно',
    en: 'Issued and received by month',
    ru: 'Выставлено и поступило по месяцам',
  },
  monthTotals: {
    uk: '{month}: виставлено {issued}, надійшло {received}',
    en: '{month}: issued {issued}, received {received}',
    ru: '{month}: выставлено {issued}, поступило {received}',
  },
  dueOn: { uk: 'строк {date}', en: 'due {date}', ru: 'срок {date}' },
  payoffStep: {
    uk: '{date}: оплачено {paid}, залишилося {left}',
    en: '{date}: paid {paid}, {left} left',
    ru: '{date}: оплачено {paid}, осталось {left}',
  },
  left: { uk: 'залишилося {amount}', en: '{amount} left', ru: 'осталось {amount}' },
  today: { uk: 'сьогодні', en: 'today', ru: 'сегодня' },

  // Managers
  team: { uk: 'Команда', en: 'Team', ru: 'Команда' },
  forPeriod: { uk: 'за вибраний період', en: 'for the selected period', ru: 'за выбранный период' },
  allManagers: {
    uk: 'Усі менеджери: {count}',
    en: 'All managers: {count}',
    ru: 'Все менеджеры: {count}',
  },
  comparison: { uk: 'Порівняння менеджерів', en: 'Manager comparison', ru: 'Сравнение менеджеров' },
  overdueShare: { uk: 'Частка прострочення', en: 'Overdue share', ru: 'Доля просрочки' },
  showTeam: { uk: 'Показати всю команду', en: 'Show the whole team', ru: 'Показать всю команду' },
  showOne: {
    uk: 'Показати лише цього менеджера',
    en: 'Show only this manager',
    ru: 'Показать только этого менеджера',
  },
  owes: { uk: 'борг {amount}', en: 'debt {amount}', ru: 'долг {amount}' },
  overdue: { uk: 'прострочено {amount}', en: 'overdue {amount}', ru: 'просрочено {amount}' },
  received: { uk: 'надійшло', en: 'received', ru: 'поступило' },
})
