import { queryClient } from '@/api/queries'
import type { Session } from '@/api/types'
import { getLanguage, getLocale, perLanguage } from '@/i18n'

/** Amounts are decimal strings; arithmetic is done in integer minor units (BigInt). */

const formatters = new Map<string, Intl.NumberFormat>()

/** The language decides how an amount is written, never in which currency it is. */
function formatter(cents: boolean) {
  const currency = queryClient.getQueryData<Session>(['session'])?.currency ?? 'UAH'
  const locale = getLocale()
  const key = `${locale}:${currency}:${cents}`
  let made = formatters.get(key)
  if (!made) {
    made = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: 2,
    })
    formatters.set(key, made)
  }
  return made
}

export const formatMoney = (value: string) =>
  // Intl accepts decimal strings and keeps every digit.
  formatter(toMinor(value) % 100n !== 0n).format(value as Intl.StringNumericLiteral)

/** Kopecks always shown, split off so that tables can align them and tone them down. */
export function moneyParts(value: string): [whole: string, rest: string] {
  const parts = formatter(true).formatToParts(value as Intl.StringNumericLiteral)
  const text = (some: Intl.NumberFormatPart[]) => some.map((part) => part.value).join('')
  const split = parts.findIndex((part) => part.type === 'decimal')
  return split < 0 ? [text(parts), ''] : [text(parts.slice(0, split)), text(parts.slice(split))]
}

const compact = perLanguage(
  (locale) => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }),
)
export const formatCompact = (value: number) => compact().format(value)

/** "486.5K" for tight places; the exact figure is always one tap away. */
export const compactMoney = (value: string) => formatCompact(Number(toMinor(value)) / 100)

export function toMinor(value: string): bigint {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole || '0') * 100n + BigInt(fraction.padEnd(2, '0').slice(0, 2))
}

export function fromMinor(value: bigint): string {
  return `${value / 100n}.${String(value % 100n).padStart(2, '0')}`
}

/** English writes 12,500.50 where Ukrainian and Russian write 12 500,50. */
const isEnglish = () => getLanguage() === 'en'

/**
 * "12 500,5" -> "12500.50"; null when it is not a positive amount of money. A comma is a
 * decimal sign, and in English also a separator when exactly three digits follow each one,
 * which no amount with kopecks can look like. "0,500" is a slip, not five hundred.
 */
export function parseAmount(input: string): string | null {
  const compacted = input.replace(/[\s\u00a0\u202f]/g, '')
  const cleaned =
    isEnglish() && /^[1-9]\d{0,2}(,\d{3})+(\.\d{1,2})?$/.test(compacted)
      ? compacted.replaceAll(',', '')
      : compacted.replace(',', '.')
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(cleaned)) return null
  const minor = toMinor(cleaned)
  return minor > 0n ? fromMinor(minor) : null
}

/** "12500.50" -> "12 500,50" or "12,500.50", for putting a value into an input. */
export function toInput(value: string): string {
  const [whole, fraction] = fromMinor(toMinor(value)).split('.')
  const [group, decimal] = isEnglish() ? [',', '.'] : ['\u00a0', ',']
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, group)
  return fraction === '00' ? grouped : `${grouped}${decimal}${fraction}`
}

export function percent(part: string, total: string): number {
  const all = toMinor(total)
  return all === 0n ? 0 : Number((toMinor(part) * 1000n) / all) / 10
}
