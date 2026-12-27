/** Dates from the API are plain calendar days (YYYY-MM-DD), never instants. */

function fromIso(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function toIso(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const todayIso = () => toIso(new Date())

export function addDays(iso: string, days: number) {
  const date = fromIso(iso)
  date.setDate(date.getDate() + days)
  return toIso(date)
}

export const daysBetween = (from: string, to: string) =>
  Math.round((fromIso(to).getTime() - fromIso(from).getTime()) / 86_400_000)

const short = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
const moment = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDate(iso: string) {
  const date = fromIso(iso)
  const year = date.getFullYear()
  return year === new Date().getFullYear() ? short.format(date) : `${short.format(date)} ${year}`
}

export const formatMoment = (instant: string) => moment.format(new Date(instant))

const rules = new Intl.PluralRules('ru-RU')

export function plural(count: number, one: string, few: string, many: string) {
  const form = rules.select(count)
  return `${count} ${form === 'one' ? one : form === 'few' ? few : many}`
}

export const days = (count: number) => plural(count, 'день', 'дня', 'дней')

export function dueLabel(dueOn: string, daysOverdue: number) {
  if (daysOverdue > 0) return `Просрочен на ${days(daysOverdue)}`
  const left = daysBetween(todayIso(), dueOn)
  if (left === 0) return 'Срок сегодня'
  if (left === 1) return 'Срок завтра'
  return `До ${formatDate(dueOn)}`
}

const monthShort = new Intl.DateTimeFormat('ru-RU', { month: 'short' })
const monthLong = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' })

export const formatMonth = (iso: string) => monthShort.format(fromIso(iso)).replace('.', '')
export const formatMonthLong = (iso: string) => monthLong.format(fromIso(iso)).replace(' г.', '')

/** The second line under a due date. */
export function dueHint(dueOn: string, daysOverdue: number) {
  if (daysOverdue > 0) return `Просрочен на ${days(daysOverdue)}`
  const left = daysBetween(todayIso(), dueOn)
  return left <= 0 ? 'Срок сегодня' : left === 1 ? 'Срок завтра' : `через ${days(left)}`
}
