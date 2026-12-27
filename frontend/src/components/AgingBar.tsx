import { motion } from 'motion/react'
import type { AgingCode, DebtsReport } from '@/api/types'
import { plural } from '@/lib/dates'
import { AGING } from '@/lib/labels'
import { percent } from '@/lib/money'
import { cx, Money } from './bits'

/** How old the debt is. The legend doubles as a filter for the list below. */
export function AgingBar({
  summary,
  selected,
  onSelect,
}: {
  summary: DebtsReport['summary']
  selected: AgingCode | null
  onSelect: (code: AgingCode | null) => void
}) {
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {summary.aging.map(({ code, amount }) => {
          const share = percent(amount, summary.outstanding)
          if (!share) return null
          return (
            <motion.span
              key={code}
              initial={false}
              animate={{ flexGrow: share, opacity: selected && selected !== code ? 0.3 : 1 }}
              className="min-w-1 basis-0 rounded-[3px]"
              style={{ backgroundColor: AGING[code].color }}
            />
          )
        })}
      </div>
      <div
        role="group"
        aria-label="Показать счета по сроку просрочки"
        className="mt-3 -ml-2 grid grid-cols-1 gap-1 min-[360px]:grid-cols-2 xl:grid-cols-4"
      >
        {summary.aging.map(({ code, amount, invoices }) => (
          <button
            key={code}
            type="button"
            disabled={!invoices}
            aria-pressed={selected === code}
            aria-label={`${AGING[code].label}: ${plural(invoices, 'счёт', 'счёта', 'счетов')}`}
            onClick={() => onSelect(selected === code ? null : code)}
            className={cx(
              'min-h-13 rounded-xl px-2 py-1.5 text-left transition-colors focus-visible:outline-white! disabled:opacity-55',
              selected === code ? 'bg-panel-raised' : 'enabled:hover:bg-panel-raised/60',
              invoices > 0 && 'cursor-pointer',
            )}
          >
            <span className="text-panel-muted flex items-center gap-1.5 text-[0.8125rem]">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: AGING[code].color }}
              />
              {AGING[code].label}
            </span>
            <Money value={amount} className="mt-0.5 block font-medium text-white" />
          </button>
        ))}
      </div>
    </div>
  )
}
