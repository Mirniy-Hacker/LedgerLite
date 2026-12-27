import { CircleCheckBig } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { type Period, useAnalytics, useInvoices } from '@/api/queries'
import type { Analytics } from '@/api/types'
import { cx, Figures, LoadError, Panel, RowsSkeleton } from '@/components/bits'
import { type CardTab, CardTabs } from '@/components/CardTabs'
import { AgingBar, AgingRows, MonthsChart, MonthsLegend } from '@/components/charts'
import { CreateMenu } from '@/components/CreateMenu'
import { FormSheet } from '@/components/FormSheet'
import { OverviewSkeleton } from '@/components/skeletons'
import { Toolbar } from '@/components/Toolbar'
import { InvoiceListItem } from '@/features/InvoiceTable'
import { PaymentList } from '@/features/PaymentList'
import { TeamList, TeamTable } from '@/features/TeamTable'
import { formatDate, plural } from '@/lib/dates'
import { useManagerFilter } from '@/lib/filters'
import { useFittingRows, useIsRoomy, useIsUltrawide, useIsWide, useParam } from '@/lib/hooks'
import { percent } from '@/lib/money'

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

const more =
  'text-accent shrink-0 rounded py-1 text-sm font-medium underline-offset-4 hover:underline pointer-coarse:py-2.5'

function Totals({ data }: { data: Analytics }) {
  const link = useSectionLink()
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
            to: link('/debts', {}),
          },
          {
            label: 'Просрочено',
            value: debt.overdue,
            tone: 'danger',
            note: `${Math.round(percent(debt.overdue, debt.outstanding))}% долга, ${plural(debt.overdue_clients, 'клиент', 'клиента', 'клиентов')}`,
            to: link('/invoices', { state: 'overdue', sort: 'due_on' }),
          },
        ]}
      />
    </Panel>
  )
}

function Chart({ data }: { data: Analytics }) {
  return (
    <div className="flex h-52 flex-col px-4 pt-3 pb-3 md:px-5 lg:h-full">
      <MonthsChart months={data.months} className="min-h-0 flex-1" />
      <div className="mt-2.5 flex justify-center lg:hidden">
        <MonthsLegend />
      </div>
    </div>
  )
}

function AgingDebt({ data }: { data: Analytics }) {
  const link = useSectionLink()
  return (
    <div className="flex h-full flex-col px-4 pt-2 pb-2 max-lg:min-h-52 max-lg:justify-center md:px-5">
      <AgingBar aging={data.aging} />
      <div className="mt-1.5 min-h-0 lg:flex-1">
        <AgingRows
          aging={data.aging}
          outstanding={data.debt.outstanding}
          isElastic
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
  )
}

/** As many managers as fit; the rest opens on request. */
function Team({
  data,
  selected,
  onSelect,
}: {
  data: Analytics
  selected: number | null
  onSelect: (id: number | null) => void
}) {
  const isWide = useIsWide()
  const [ref, fits] = useFittingRows(48, useIsRoomy(), 4, 32)
  const [isOpen, setOpen] = useState(false)
  const rows = data.managers ?? []
  // The last line is given to the link when somebody is left out.
  const shown = rows.length > fits ? rows.slice(0, Math.max(1, fits - 1)) : rows
  const View = isWide ? TeamTable : TeamList
  return (
    <div ref={ref} className="h-full max-lg:min-h-52">
      <View rows={shown} selected={selected} onSelect={onSelect} />
      {shown.length < rows.length ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-accent border-separator hover:bg-surface-secondary h-11 w-full cursor-pointer border-t text-sm font-medium transition-colors"
        >
          Все менеджеры: {rows.length}
        </button>
      ) : null}
      <FormSheet isOpen={isOpen} onOpenChange={setOpen} title="Менеджеры">
        <TeamList
          rows={rows}
          selected={selected}
          onSelect={(id) => {
            setOpen(false)
            onSelect(id)
          }}
        />
      </FormSheet>
    </div>
  )
}

function useOverdue(manager: number | null) {
  return useInvoices({ state: 'overdue', manager, ordering: 'due_on', page_size: 20 })
}

/** Who to call first: the longest overdue invoices, as many as the screen has room for. */
function Overdue({ manager }: { manager: number | null }) {
  const [ref, fits] = useFittingRows(48, useIsRoomy(), 3)
  const query = useOverdue(manager)
  const rows = query.data?.pages[0].results ?? []
  return (
    <div ref={ref} className="@container h-full overflow-hidden">
      {query.isPending ? (
        <RowsSkeleton rows={3} />
      ) : query.isError && !query.data ? (
        <LoadError error={query.error} retry={() => query.refetch()} />
      ) : rows.length ? (
        <ul className="lg:*:h-12">
          {rows.slice(0, fits).map((invoice) => (
            <InvoiceListItem key={invoice.id} invoice={invoice} heading="client" />
          ))}
        </ul>
      ) : (
        <p className="text-muted flex items-center gap-2 px-4 pt-1 pb-4 text-sm md:px-5">
          <CircleCheckBig className="text-success-tone size-4" aria-hidden />
          Просроченных счетов нет.
        </p>
      )}
    </div>
  )
}

function RecentPayments({ data }: { data: Analytics }) {
  const [ref, fits] = useFittingRows(48, useIsRoomy(), 3)
  return (
    <div ref={ref} className="h-full overflow-hidden max-lg:pb-1">
      <PaymentList payments={data.recent_payments.slice(0, fits)} showClient />
    </div>
  )
}

/** The latest payments in full, without leaving the overview. */
function AllPayments({ data }: { data: Analytics }) {
  const [isOpen, setOpen] = useState(false)
  if (data.recent_payments.length < 4) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cx(more, 'cursor-pointer')}>
        Ещё
      </button>
      <FormSheet isOpen={isOpen} onOpenChange={setOpen} title="Последние оплаты">
        <div
          className="-mx-3"
          onClick={(event) => (event.target as Element).closest('a') && setOpen(false)}
        >
          <PaymentList payments={data.recent_payments} showClient />
        </div>
      </FormSheet>
    </>
  )
}

/** Phones and tablets: the same blocks, two of them at a time, the rest behind tabs. */
function Cards({
  data,
  manager,
  onManager,
}: {
  data: Analytics
  manager: number | null
  onManager: (id: number | null) => void
}) {
  const isRoomy = useIsRoomy()
  const isUltrawide = useIsUltrawide()
  const link = useSectionLink()
  const overdueCount = useOverdue(manager).data?.pages[0].count

  const chart: CardTab = {
    id: 'chart',
    label: isRoomy ? 'Динамика оплат' : 'Динамика',
    aside: isRoomy ? <MonthsLegend /> : null,
    content: <Chart data={data} />,
  }
  const team: CardTab[] = data.managers
    ? [
        {
          id: 'team',
          label: 'Менеджеры',
          aside: isRoomy ? <span className="text-muted text-sm">за выбранный период</span> : null,
          content: <Team data={data} selected={manager} onSelect={onManager} />,
        },
      ]
    : []
  const aging: CardTab = {
    id: 'aging',
    label: isRoomy ? 'Долг по срокам' : 'Сроки',
    aside: isRoomy ? (
      <Link to={link('/debts', {})} className={more}>
        К долгам
      </Link>
    ) : null,
    content: <AgingDebt data={data} />,
  }
  const overdue: CardTab = {
    id: 'overdue',
    label: isRoomy ? 'Давно просрочены' : 'Просрочены',
    count: overdueCount,
    aside: overdueCount ? (
      <Link to={link('/invoices', { state: 'overdue', sort: 'due_on' })} className={more}>
        Все
      </Link>
    ) : null,
    content: <Overdue manager={manager} />,
  }
  const payments: CardTab = {
    id: 'payments',
    label: isRoomy ? 'Последние оплаты' : 'Оплаты',
    aside: <AllPayments data={data} />,
    content: <RecentPayments data={data} />,
  }

  if (!isRoomy) {
    return (
      <>
        <CardTabs name="figures" label="Показатели" tabs={[chart, aging, ...team]} />
        <CardTabs name="attention" label="Требует внимания" tabs={[overdue, payments]} />
      </>
    )
  }
  if (isUltrawide) {
    return (
      <>
        <div className="grid min-h-0 grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4">
          <CardTabs label="Показатели" tabs={[chart]} className="overflow-visible!" />
          <CardTabs label="Долг" tabs={[aging]} />
        </div>
        <div className="grid min-h-0 auto-cols-[minmax(0,1fr)] grid-flow-col gap-4">
          <CardTabs label="Просрочены" tabs={[overdue]} />
          {team.length ? <CardTabs label="Команда" tabs={team} /> : null}
          <CardTabs label="Оплаты" tabs={[payments]} />
        </div>
      </>
    )
  }
  return (
    <>
      <div className="grid min-h-0 grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] gap-4">
        <CardTabs
          name="figures"
          label="Показатели"
          tabs={[chart, ...team]}
          className="overflow-visible!"
        />
        <CardTabs label="Долг" tabs={[aging]} />
      </div>
      <div className="grid min-h-0 grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] gap-4">
        <CardTabs label="Просрочены" tabs={[overdue]} />
        <CardTabs label="Оплаты" tabs={[payments]} />
      </div>
    </>
  )
}

export function OverviewPage() {
  const { manager, filters } = useManagerFilter()
  const [period, setPeriod] = useParam('months')
  const months = (period === '3' || period === '12' ? Number(period) : 6) as Period
  const analytics = useAnalytics({ months, manager })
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
        <OverviewSkeleton />
      ) : (
        // Everything on one screen from 1024px up: the rows share the height that is left.
        <div
          className={cx(
            'grid grid-cols-1 gap-3 transition-opacity md:gap-4 lg:h-[calc(100dvh-5rem)] lg:min-h-[34rem] lg:grid-rows-[auto_minmax(0,1.15fr)_minmax(0,1fr)] min-[2200px]:grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)]',
            analytics.isPlaceholderData && 'opacity-60',
          )}
        >
          <Totals data={data} />
          <Cards
            data={data}
            manager={manager}
            onManager={(id) => filters[0]?.onChange(id ? String(id) : '')}
          />
        </div>
      )}
    </>
  )
}
