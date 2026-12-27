import { queryClient } from '@/api/queries'
import type { Session } from '@/api/types'

/** Amounts are decimal strings; arithmetic is done in integer minor units (BigInt). */

const formatters = new Map<string, Intl.NumberFormat>()

export function formatMoney(value: string, { cents = 'auto' as 'auto' | 'always' } = {}) {
  const currency = queryClient.getQueryData<Session>(['session'])?.currency ?? 'UAH'
  const whole = cents === 'auto' && toMinor(value) % 100n === 0n
  const key = `${currency}:${whole}`
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    })
    formatters.set(key, formatter)
  }
  // Intl accepts decimal strings and keeps every digit.
  return formatter.format(value as Intl.StringNumericLiteral)
}

const fraction = /^(.*?)(,\d{2})?(\u00a0\D+)$/

/** Kopecks always shown, split off so that tables can align them and tone them down. */
export function moneyParts(value: string): [whole: string, rest: string] {
  const text = formatMoney(value, { cents: 'always' })
  const match = fraction.exec(text)
  return match ? [match[1], `${match[2] ?? ''}${match[3]}`] : [text, '']
}

const compact = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 })
export const formatCompact = (value: number) => compact.format(value)

/** "486,5 тыс." for tight places; the exact figure is always one tap away. */
export const compactMoney = (value: string) => formatCompact(Number(toMinor(value)) / 100)

export function toMinor(value: string): bigint {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole || '0') * 100n + BigInt(fraction.padEnd(2, '0').slice(0, 2))
}

export function fromMinor(value: bigint): string {
  return `${value / 100n}.${String(value % 100n).padStart(2, '0')}`
}

/** "12 500,5" -> "12500.50"; null when it is not a positive amount of money. */
export function parseAmount(input: string): string | null {
  const cleaned = input.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(cleaned)) return null
  const minor = toMinor(cleaned)
  return minor > 0n ? fromMinor(minor) : null
}

/** "12500.50" -> "12 500,50", for putting a value into an input. */
export function toInput(value: string): string {
  const [whole, fraction] = fromMinor(toMinor(value)).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, '\u00a0')
  return fraction === '00' ? grouped : `${grouped},${fraction}`
}

export function percent(part: string, total: string): number {
  const all = toMinor(total)
  return all === 0n ? 0 : Number((toMinor(part) * 1000n) / all) / 10
}
