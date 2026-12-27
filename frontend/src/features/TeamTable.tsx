import type { TeamRow } from '@/api/types'
import { count, t } from '@/i18n'
import { common, units } from '@/i18n/messages/common'
import { overview } from '@/i18n/messages/overview'
import { cx, Money, MoneyCell } from '@/components/bits'
import { compactMoney, percent, toMinor } from '@/lib/money'

const MONEY = [
  [common.issued, 'issued', 'text-neutral-tone'],
  [common.received, 'received', 'font-semibold'],
  [common.debt, 'outstanding', 'text-neutral-tone'],
  [common.overdue, 'overdue', 'text-danger-tone font-medium'],
] as const

interface Props {
  rows: TeamRow[]
  selected: number | null
  onSelect: (id: number | null) => void
}

const clients = (row: TeamRow) => count(row.clients, units.client)

function Name({ row, selected, onSelect }: { row: TeamRow } & Omit<Props, 'rows'>) {
  const isSelected = selected === row.manager.id
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      title={t(isSelected ? overview.showTeam : overview.showOne)}
      onClick={() => onSelect(isSelected ? null : row.manager.id)}
      className="hover:text-accent block max-w-full cursor-pointer truncate rounded text-left font-medium transition-colors"
    >
      {row.manager.name}
    </button>
  )
}

function OverdueShare({ row }: { row: TeamRow }) {
  const share = percent(row.overdue, row.outstanding)
  return (
    <span className="flex items-center gap-2">
      <span className="bg-surface-tertiary h-1.5 min-w-0 flex-1 overflow-hidden rounded-full">
        <span
          className="block h-full rounded-full"
          style={{ width: `${share}%`, backgroundColor: 'var(--aging-3)' }}
        />
      </span>
      <span className="text-muted w-9 text-right text-xs tabular-nums">{Math.round(share)}%</span>
    </span>
  )
}

/** Managers side by side; choosing one narrows the whole overview. Rows are 48px high. */
export function TeamTable({ rows, selected, onSelect }: Props) {
  return (
    <div className="@container">
      <table
        aria-label={t(overview.comparison)}
        className="w-full table-fixed border-separate border-spacing-0 text-sm"
      >
        <thead className="text-muted text-xs">
          <tr className="[&>th]:border-separator [&>th]:border-b [&>th]:font-medium">
            <th scope="col" className="cell h-8 py-0! text-left">
              {t(common.manager)}
            </th>
            <th scope="col" className="cell hidden w-24 py-0! text-right @4xl:table-cell">
              {t(common.clients)}
            </th>
            {MONEY.map(([label, key]) => (
              <th
                key={key}
                scope="col"
                className={cx(
                  'cell w-34 @4xl:w-31 py-0! text-right',
                  key === 'issued' && 'hidden @3xl:table-cell',
                )}
              >
                {t(label)}
              </th>
            ))}
            <th scope="col" className="cell hidden w-40 py-0! pr-5! text-left @4xl:table-cell">
              {t(overview.overdueShare)}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.manager.id}
              className={cx(
                '[&:not(:last-child)>td]:border-b [&>td]:border-separator',
                selected === row.manager.id && 'bg-accent-soft/60',
              )}
            >
              <td className="cell h-12 py-0!">
                <Name row={row} selected={selected} onSelect={onSelect} />
                <span className="text-muted block text-xs @4xl:hidden">{clients(row)}</span>
              </td>
              <td className="cell hidden py-0! text-right tabular-nums @4xl:table-cell">
                {row.clients}
              </td>
              {MONEY.map(([, key, tone]) => (
                <td
                  key={key}
                  className={cx(
                    'cell py-0! text-right',
                    key === 'issued' && 'hidden @3xl:table-cell',
                  )}
                >
                  <MoneyCell value={row[key]} className={tone} />
                </td>
              ))}
              <td className="cell hidden py-0! pr-5! @4xl:table-cell">
                <OverdueShare row={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The same comparison in two lines a person. */
export function TeamList({ rows, selected, onSelect }: Props) {
  return (
    <ul className="divide-separator divide-y">
      {rows.map((row) => (
        <li
          key={row.manager.id}
          className={cx(
            'flex h-14 items-center justify-between gap-3 px-4 text-sm',
            selected === row.manager.id && 'bg-accent-soft/60',
          )}
        >
          <div className="min-w-0">
            <Name row={row} selected={selected} onSelect={onSelect} />
            <p className="text-muted truncate text-xs leading-5">
              {t(overview.owes, { amount: compactMoney(row.outstanding) })}
              {toMinor(row.overdue) > 0n ? (
                <span className="text-danger-tone">
                  {' · '}
                  {t(overview.overdue, { amount: compactMoney(row.overdue) })}
                </span>
              ) : null}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <Money value={row.received} className="font-semibold" />
            <p className="text-muted text-xs leading-5">{t(overview.received)}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
