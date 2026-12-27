import { count, perLanguage, t } from '@/i18n'
import { dates, units } from '@/i18n/messages/common'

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

const dateFormat = (options: Intl.DateTimeFormatOptions) =>
  perLanguage((locale) => new Intl.DateTimeFormat(locale, options))

const short = dateFormat({ day: 'numeric', month: 'short' })
const moment = dateFormat({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const monthShort = dateFormat({ month: 'short' })
const monthLong = dateFormat({ month: 'long', year: 'numeric' })

export function formatDate(iso: string) {
  const date = fromIso(iso)
  const year = date.getFullYear()
  return year === new Date().getFullYear()
    ? short().format(date)
    : `${short().format(date)} ${year}`
}

export const formatMoment = (instant: string) => moment().format(new Date(instant))
export const formatMonth = (iso: string) => monthShort().format(fromIso(iso)).replace('.', '')
/** Without the "р." or "г." that Ukrainian and Russian put after the year. */
export const formatMonthLong = (iso: string) =>
  monthLong()
    .format(fromIso(iso))
    .replace(/\s\S\.$/, '')

export const days = (value: number) => count(value, units.day)

function due(dueOn: string, daysOverdue: number, later: (left: number) => string) {
  if (daysOverdue > 0) return t(dates.overdueBy, { days: days(daysOverdue) })
  const left = daysBetween(todayIso(), dueOn)
  if (left <= 0) return t(dates.dueToday)
  return left === 1 ? t(dates.dueTomorrow) : later(left)
}

export const dueLabel = (dueOn: string, daysOverdue: number) =>
  due(dueOn, daysOverdue, () => t(dates.dueBy, { date: formatDate(dueOn) }))

/** The second line under a due date. */
export const dueHint = (dueOn: string, daysOverdue: number) =>
  due(dueOn, daysOverdue, (left) => t(dates.dueIn, { days: days(left) }))
