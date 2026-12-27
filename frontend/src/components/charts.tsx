import { motion } from 'motion/react'
import { type ReactNode, useId } from 'react'
import type { Aging, AgingCode, MonthTotals } from '@/api/types'
import { count, rich, t } from '@/i18n'
import { common, units as nouns } from '@/i18n/messages/common'
import { overview } from '@/i18n/messages/overview'
import { daysBetween, formatDate, formatMonth, formatMonthLong } from '@/lib/dates'
import { AGING } from '@/lib/labels'
import { formatCompact, percent, toMinor } from '@/lib/money'
import { cx, Money } from './bits'

const SERIES = [
  { id: 'issued', label: common.issued, color: 'var(--chart-issued)' },
  { id: 'received', label: common.received, color: 'var(--chart-received)' },
] as const

/** Round axis steps: 1, 2, 2.5 or 5 times a power of ten. */
function axis(max: number, lines: number) {
  if (max <= 0) return { top: 1, ticks: [0] }
  const raw = max / lines
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= raw)!
  const count = Math.ceil(max / step)
  return { top: step * count, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) }
}

// Only for drawing; every figure shown as text comes from the exact string.
const units = (value: string) => Number(toMinor(value)) / 100

export function MonthsLegend() {
  return (
    <ul className="text-muted flex shrink-0 gap-4 text-[0.8125rem]">
      {SERIES.map(({ id, label, color }) => (
        <li key={id} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: color }} aria-hidden />
          {t(label)}
        </li>
      ))}
    </ul>
  )
}

/** Issued against received, month by month. Each month is focusable and read aloud. */
export function MonthsChart({ months, className }: { months: MonthTotals[]; className?: string }) {
  const max = Math.max(...months.flatMap((row) => [units(row.issued), units(row.received)]))
  const { top, ticks } = axis(max, 4)
  const isDense = months.length > 6
  return (
    <div
      className={cx(
        'grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto]',
        className,
      )}
    >
      <div className="text-muted relative w-16 text-xs tabular-nums" aria-hidden>
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-3 translate-y-1/2 whitespace-nowrap"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            {max > 0 ? formatCompact(tick) : '0'}
          </span>
        ))}
      </div>
      <div className="@container relative">
        {ticks.map((tick) => (
          <span
            key={tick}
            aria-hidden
            className={cx('absolute inset-x-0 h-px', tick ? 'bg-separator' : 'bg-border')}
            style={{ bottom: `${(tick / top) * 100}%` }}
          />
        ))}
        <div role="group" aria-label={t(overview.byMonth)} className="absolute inset-0 flex">
          {months.map((row, index) => {
            const highest = Math.max(units(row.issued), units(row.received)) / top
            const third = index / months.length
            return (
              <button
                key={row.month}
                type="button"
                aria-label={t(overview.monthTotals, {
                  month: formatMonthLong(row.month),
                  issued: row.issued,
                  received: row.received,
                })}
                className="group hover:bg-surface-secondary/70 focus-visible:bg-surface-secondary relative flex min-w-0 flex-1 items-end justify-center gap-0.5 rounded-t-lg transition-colors"
              >
                {SERIES.map(({ id, color }) => (
                  <motion.span
                    key={id}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.22, delay: index * 0.01 }}
                    className={cx(
                      'origin-bottom rounded-t transition-[height] duration-250 motion-reduce:transition-none',
                      isDense ? 'w-[28%] max-w-4 @5xl:max-w-8' : 'w-[24%] max-w-7 @5xl:max-w-12',
                    )}
                    style={{ height: `${(units(row[id]) / top) * 100}%`, backgroundColor: color }}
                  />
                ))}
                <span
                  className={cx(
                    'bg-overlay shadow-overlay pointer-events-none absolute z-10 hidden w-max rounded-lg px-3 py-2 text-left text-xs group-hover:block group-focus-visible:block',
                    third < 0.3 ? 'left-0' : third > 0.6 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                  )}
                  style={{ bottom: `min(calc(${highest * 100}% + 0.5rem), calc(100% - 4.25rem))` }}
                >
                  <span className="mb-1 block font-medium">{formatMonthLong(row.month)}</span>
                  {SERIES.map(({ id, label, color }) => (
                    <span key={id} className="flex items-center gap-1.5 leading-5">
                      <span className="size-2 rounded-[2px]" style={{ backgroundColor: color }} />
                      <span className="text-muted">{t(label)}</span>
                      <Money value={row[id]} className="ml-auto pl-3 font-medium" />
                    </span>
                  ))}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="text-muted col-start-2 flex pt-2 text-xs" aria-hidden>
        {months.map((row) => (
          <span key={row.month} className="min-w-0 flex-1 truncate text-center">
            {formatMonth(row.month)}
          </span>
        ))}
      </div>
    </div>
  )
}

export interface PayoffStep {
  id: number
  date: string
  amount: string
  /** Still owed after this payment. */
  left: string
}

/**
 * How an invoice is being paid off: what was still owed on every day from its issue, against
 * the due date. What is owed after that date turns red.
 */
export function PayoffChart({
  amount,
  issuedOn,
  dueOn,
  steps,
  until,
  isToday,
  className,
}: {
  amount: string
  issuedOn: string
  dueOn: string
  /** In the order the money came. */
  steps: PayoffStep[]
  until: string
  isToday: boolean
  className?: string
}) {
  const id = useId()
  const dates = [issuedOn, dueOn, until, ...steps.map(({ date }) => date)].sort()
  const start = dates[0]
  const end = dates[dates.length - 1]
  const span = Math.max(daysBetween(start, end), 1)
  const { top, ticks } = axis(units(amount), 3)
  const x = (date: string) => (daysBetween(start, date) / span) * 100
  const y = (value: string) => 100 - (units(value) / top) * 100

  let line = `M0 ${y(amount)}`
  for (const { date, left } of steps) line += `H${x(date)}V${y(left)}`
  line += `H${x(until)}`
  // The label turns to the side that has room for it.
  const dueSide = x(dueOn) > 60 ? 'right-1.5' : 'left-1.5'

  return (
    <div
      className={cx(
        'grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto]',
        className,
      )}
    >
      <div className="text-muted relative w-16 text-xs tabular-nums" aria-hidden>
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-3 translate-y-1/2 whitespace-nowrap"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            {formatCompact(tick)}
          </span>
        ))}
      </div>
      <div className="relative">
        {ticks.map((tick) => (
          <span
            key={tick}
            aria-hidden
            className={cx('absolute inset-x-0 h-px', tick ? 'bg-separator' : 'bg-border')}
            style={{ bottom: `${(tick / top) * 100}%` }}
          />
        ))}
        <motion.svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <clipPath id={`${id}-before`}>
            <rect width={x(dueOn)} height="100" />
          </clipPath>
          <clipPath id={`${id}-after`}>
            <rect x={x(dueOn)} width={100 - x(dueOn)} height="100" />
          </clipPath>
          <path
            d={`${line}V100H0Z`}
            clipPath={`url(#${id}-before)`}
            fill="var(--chart-received)"
            fillOpacity={0.1}
          />
          <path
            d={`${line}V100H0Z`}
            clipPath={`url(#${id}-after)`}
            fill="var(--aging-3)"
            fillOpacity={0.12}
          />
          <path
            d={line}
            fill="none"
            stroke="var(--chart-received)"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        </motion.svg>
        <span
          aria-hidden
          className="border-neutral-tone/50 absolute inset-y-0 border-l border-dashed"
          style={{ left: `${x(dueOn)}%` }}
        >
          <span
            className={cx('text-neutral-tone absolute top-0 text-xs whitespace-nowrap', dueSide)}
          >
            {t(overview.dueOn, { date: formatDate(dueOn) })}
          </span>
        </span>
        {steps.map(({ id: payment, date, amount: paid, left }) => {
          const at = x(date)
          return (
            <button
              key={payment}
              type="button"
              aria-label={t(overview.payoffStep, { date: formatDate(date), paid, left })}
              className="group absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
              style={{ left: `${at}%`, top: `${y(left)}%` }}
            >
              <span className="bg-accent ring-surface size-2.5 rounded-full ring-2 transition-transform group-hover:scale-125" />
              <span
                className={cx(
                  'bg-overlay shadow-overlay pointer-events-none absolute bottom-full z-10 hidden w-max rounded-lg px-3 py-2 text-left text-xs group-hover:block group-focus-visible:block',
                  at < 20 ? 'left-0' : at > 80 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                )}
              >
                <span className="block font-medium">{formatDate(date)}</span>
                <span className="text-muted">{t(common.paid)} </span>
                <Money value={paid} className="font-medium" />
                <span className="text-muted block">
                  {rich(overview.left, { amount: <Money value={left} /> })}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="text-muted col-start-2 flex justify-between pt-2 text-xs" aria-hidden>
        <span>{formatDate(start)}</span>
        <span>{isToday && end === until ? t(overview.today) : formatDate(end)}</span>
      </div>
    </div>
  )
}

/** How old the debt is, as one bar. */
export function AgingBar({ aging, selected }: { aging: Aging; selected?: AgingCode | null }) {
  const total = aging.reduce((sum, { amount }) => sum + toMinor(amount), 0n)
  if (!total) return <div className="bg-surface-tertiary h-2.5 rounded-full" aria-hidden />
  return (
    <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
      {aging.map(({ code, amount }) => {
        const share = Number((toMinor(amount) * 1000n) / total)
        if (!share) return null
        return (
          <motion.span
            key={code}
            initial={false}
            animate={{ flexGrow: share, opacity: selected && selected !== code ? 0.3 : 1 }}
            className="min-w-1 basis-0 rounded-[2px]"
            style={{ backgroundColor: AGING[code].color }}
          />
        )
      })}
    </div>
  )
}

/** The same ages as rows with exact figures; `wrap` turns a row into a link or a button. */
export function AgingRows({
  aging,
  outstanding,
  wrap,
  isElastic,
}: {
  aging: Aging
  outstanding: string
  wrap?: (code: AgingCode, isEmpty: boolean, content: ReactNode) => ReactNode
  /** Rows share the height that is there. */
  isElastic?: boolean
}) {
  return (
    <ul
      className={cx(
        isElastic &&
          'divide-separator flex h-full flex-col divide-y lg:*:flex lg:*:flex-1 lg:*:flex-col lg:*:justify-center',
      )}
    >
      {aging.map(({ code, amount, invoices }) => {
        const content = (
          <span className="flex min-h-8 items-center gap-2.5 text-sm pointer-coarse:min-h-10">
            <span
              className="size-2.5 shrink-0 rounded-[3px]"
              style={{ backgroundColor: AGING[code].color }}
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate">
              <span className="@max-2xs:hidden">{t(AGING[code].label)}</span>
              <span className="@2xs:hidden">{t(AGING[code].short)}</span>
              {invoices ? (
                <span className="text-muted ml-2 text-xs @max-xs:hidden">
                  {count(invoices, nouns.invoice)}
                </span>
              ) : null}
            </span>
            <Money value={amount} className="font-medium" />
            <span className="text-muted w-8 text-right text-xs tabular-nums">
              {Math.round(percent(amount, outstanding))}%
            </span>
          </span>
        )
        return (
          <li key={code} className="@container">
            {wrap ? wrap(code, !invoices, content) : content}
          </li>
        )
      })}
    </ul>
  )
}
