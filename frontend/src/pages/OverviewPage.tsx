import { CircleCheckBig } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { type Period, useAnalytics, useInvoices } from '@/api/queries'
import type { Analytics, TeamRow } from '@/api/types'
import {
  cx,
  Figures,
  LoadError,
  Money,
  MoneyCell,
  Panel,
  PanelHeader,
  RowsSkeleton,
} from '@/components/bits'
import { AgingBar, AgingRows, MonthsChart, MonthsLegend } from '@/components/charts'
import { CreateMenu } from '@/components/CreateMenu'
import { Toolbar } from '@/components/Toolbar'
import { PaymentList } from '@/features/ClientView'
import { InvoiceTable } from '@/features/InvoiceTable'
import { formatDate, plural } from '@/lib/dates'
import { useManagerFilter } from '@/lib/filters'
import { useIsWide, useParam } from '@/lib/hooks'
import { percent, toMinor } from '@/lib/money'

const PERIODS = [
  { id: '3', label: '3 месяца' },
  { id: '', label: '6 месяцев' },
  { id: '12', label: '12 месяцев' },
]

/** Carries the manager filter over to the list the figure comes from. */
function useSectionLink() {
  const [params] = useSearchParams()
  const manager = params.get('manager')
  return (path: string, query: Record<string, string>) => {
    const next = new URLSearchParams(query)
    if (manager) next.set('manager', manager)
    return next.size ? `${path}?${next}` : path
  }
}

function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="text-accent shrink-0 py-1 text-sm font-medium underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  )
}

function Totals({ data }: { data: Analytics }) {
  const { debt } = data
  return (
    <Panel className="@container">
      <Figures
        items={[
          {
            label: 'Выставлено',
            value: data.issued.amount,
            note: plural(data.issued.count, 'счёт', 'счёта', 'счетов'),
          },
          {
            label: 'Поступило',
            value: data.received.amount,
            tone: 'success',
            note: plural(data.received.count, 'платёж', 'платежа', 'платежей'),
          },
          {
            label: 'Задолженность',
            value: debt.outstanding,
            note: `${plural(debt.invoices, 'счёт', 'счёта', 'счетов')} у ${plural(debt.clients, 'клиента', 'клиентов', 'клиентов')}`,
          },
          {
            label: 'Просрочено',
            value: debt.overdue,
            tone: 'danger',
            note: `${Math.round(percent(debt.overdue, debt.outstanding))}% долга, ${plural(debt.overdue_clients, 'клиент', 'клиента', 'клиентов')}`,
          },
        ]}
      />
    </Panel>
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

function Team({
  rows,
  selected,
  onSelect,
}: {
  rows: TeamRow[]
  selected: number | null
  onSelect: (id: number | null) => void
}) {
  const isWide = useIsWide()
  const money = [
    ['Выставлено', 'issued', 'text-neutral-tone'],
    ['Поступило', 'received', 'font-semibold'],
    ['Долг', 'outstanding', 'text-neutral-tone'],
    ['Просрочено', 'overdue', 'text-danger-tone font-medium'],
  ] as const

  const name = (row: TeamRow) => (
    <button
      type="button"
      aria-pressed={selected === row.manager.id}
      onClick={() => onSelect(selected === row.manager.id ? null : row.manager.id)}
      className="hover:text-accent block max-w-full cursor-pointer truncate rounded text-left font-medium transition-colors"
    >
      {row.manager.name}
    </button>
  )
  const clients = (row: TeamRow) => plural(row.clients, 'клиент', 'клиента', 'клиентов')

  return (
    <Panel>
      <PanelHeader title="Менеджеры" note="за выбранный период">
        {selected ? (
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-accent cursor-pointer py-1 text-sm font-medium"
          >
            Вся команда
          </button>
        ) : null}
      </PanelHeader>
      {isWide ? (
        <div className="@container">
          <table
            aria-label="Сравнение менеджеров"
            className="w-full table-fixed border-separate border-spacing-0 text-sm"
          >
            <thead className="text-muted text-xs">
              <tr className="[&>th]:border-separator [&>th]:border-b [&>th]:font-medium">
                <th scope="col" className="cell py-1.5! text-left">
                  Менеджер
                </th>
                {money.map(([label, key]) => (
                  <th
                    key={key}
                    scope="col"
                    className={cx(
                      'cell w-36 py-1.5! text-right',
                      key === 'issued' && 'hidden @3xl:table-cell',
                    )}
                  >
                    {label}
                  </th>
                ))}
                <th scope="col" className="cell hidden w-48 py-1.5! pr-5! text-left @4xl:table-cell">
                  Доля просрочки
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
                  <td className="cell h-12">
                    {name(row)}
                    <span className="text-muted block text-xs">{clients(row)}</span>
                  </td>
                  {money.map(([, key, tone]) => (
                    <td
                      key={key}
                      className={cx('cell text-right', key === 'issued' && 'hidden @3xl:table-cell')}
                    >
                      <MoneyCell value={row[key]} className={tone} />
                    </td>
                  ))}
                  <td className="cell hidden pr-5! @4xl:table-cell">
                    <OverdueShare row={row} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="divide-separator divide-y">
          {rows.map((row) => (
            <li
              key={row.manager.id}
              className={cx('px-4 py-3', selected === row.manager.id && 'bg-accent-soft/60')}
            >
              <div className="flex items-baseline justify-between gap-3">
                {name(row)}
                <span className="text-muted shrink-0 text-sm">{clients(row)}</span>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                {money.map(([label, key, tone]) => (
                  <div key={key}>
                    <dt className="text-muted text-[0.8125rem]">{label}</dt>
                    <dd>
                      <Money value={row[key]} className={cx(tone, toMinor(row[key]) === 0n && 'text-muted!')} />
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function Attention({ manager }: { manager: number | null }) {
  const link = useSectionLink()
  const overdue = useInvoices({ state: 'overdue', manager, ordering: 'due_on', page_size: 5 })
  const rows = overdue.data?.pages[0].results ?? []
  const count = overdue.data?.pages[0].count
  return (
    <Panel>
      <PanelHeader title="Давно просрочены" note={count || undefined}>
        {rows.length ? (
          <MoreLink to={link('/invoices', { state: 'overdue', sort: 'due_on' })}>Все</MoreLink>
        ) : null}
      </PanelHeader>
      {overdue.isPending ? (
        <RowsSkeleton rows={5} />
      ) : overdue.isError && !overdue.data ? (
        <LoadError error={overdue.error} retry={() => overdue.refetch()} />
      ) : rows.length ? (
        <InvoiceTable invoices={rows} heading="client" />
      ) : (
        <p className="text-muted flex items-center gap-2 px-4 pb-4 text-sm md:px-5">
          <CircleCheckBig className="text-success-tone size-4" aria-hidden />
          Просроченных счетов нет.
        </p>
      )}
    </Panel>
  )
}

export function OverviewPage() {
  const { manager, filters } = useManagerFilter()
  const [period, setPeriod] = useParam('months')
  const months = (period === '3' || period === '12' ? Number(period) : 6) as Period
  const analytics = useAnalytics({ months, manager })
  const link = useSectionLink()
  const data = analytics.data

  return (
    <>
      <Toolbar
        title="Обзор"
        filters={[
          ...filters.map((filter) => ({ ...filter, isInline: true })),
          {
            id: 'months',
            label: 'Период',
            value: months === 6 ? '' : String(months),
            onChange: setPeriod,
            options: PERIODS,
            isInline: true,
          },
        ]}
      >
        {data ? (
          <p className="text-muted mr-2 text-sm max-xl:hidden">
            {formatDate(data.since)} – {formatDate(data.until)}
          </p>
        ) : null}
        <CreateMenu />
      </Toolbar>

      {analytics.isError && !data ? (
        <Panel>
          <LoadError error={analytics.error} retry={() => analytics.refetch()} />
        </Panel>
      ) : !data ? (
        <Panel>
          <RowsSkeleton rows={8} />
        </Panel>
      ) : (
        <div
          className={cx(
            'grid grid-cols-1 gap-3 transition-opacity md:gap-4',
            analytics.isPlaceholderData && 'opacity-60',
          )}
        >
          <Totals data={data} />
          <div className="grid grid-cols-1 gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
            <Panel className="flex flex-col overflow-visible">
              <PanelHeader title="Динамика оплат">
                <MonthsLegend />
              </PanelHeader>
              <div className="flex-1 px-4 pt-4 pb-4 md:px-5">
                <MonthsChart months={data.months} className="h-52 lg:h-full lg:min-h-40" />
              </div>
            </Panel>
            <Panel>
              <PanelHeader title="Долг по срокам">
                <MoreLink to={link('/debts', {})}>К долгам</MoreLink>
              </PanelHeader>
              <div className="px-4 pt-2 pb-2.5 md:px-5">
                <AgingBar aging={data.aging} />
                <div className="mt-2">
                  <AgingRows
                    aging={data.aging}
                    outstanding={data.debt.outstanding}
                    wrap={(code, isEmpty, content) =>
                      isEmpty ? (
                        <div className="opacity-60">{content}</div>
                      ) : (
                        <Link
                          to={link('/debts', { age: code })}
                          className="hover:bg-surface-secondary -mx-2 block rounded-lg px-2 transition-colors"
                        >
                          {content}
                        </Link>
                      )
                    }
                  />
                </div>
              </div>
            </Panel>
          </div>
          {data.managers ? (
            <Team
              rows={data.managers}
              selected={manager}
              onSelect={(id) => filters[0]?.onChange(id ? String(id) : '')}
            />
          ) : null}
          <div className="grid grid-cols-1 items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
            <Attention manager={manager} />
            <Panel>
              <PanelHeader title="Последние оплаты" />
              {data.recent_payments.length ? (
                <PaymentList payments={data.recent_payments} showClient />
              ) : (
                <p className="text-muted px-4 pb-4 text-sm md:px-5">Оплат ещё не было.</p>
              )}
            </Panel>
          </div>
        </div>
      )}
    </>
  )
}
