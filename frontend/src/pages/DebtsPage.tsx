import { Button } from '@heroui/react'
import {
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleCheckBig,
  Phone,
  Plus,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useDebts, useSession } from '@/api/queries'
import type { AgingCode, DebtRow, DebtsReport, Invoice } from '@/api/types'
import {
  cx,
  EmptyNote,
  Figures,
  LoadError,
  Money,
  MoneyCell,
  Panel,
  PeekLink,
  RowsSkeleton,
} from '@/components/bits'
import { AgingBar } from '@/components/charts'
import { type Column, HeaderRow, Row, useRowEvents } from '@/components/DataTable'
import { MoreMenu } from '@/components/Menu'
import { type SortOption, Toolbar } from '@/components/Toolbar'
import { useActions } from '@/features/actions'
import { DueCell, InvoiceListItem, InvoiceName, PayButton } from '@/features/InvoiceTable'
import { telHref, useClientMenu, useInvoiceMenu } from '@/features/menus'
import { days, plural } from '@/lib/dates'
import { useManagerFilter } from '@/lib/filters'
import { useIsWide, useParam, usePeek, useSearchParam } from '@/lib/hooks'
import { AGING, agingOf } from '@/lib/labels'
import { fromMinor, percent, toMinor } from '@/lib/money'

const SORTS: SortOption[] = [
  { id: 'age', label: 'Давность просрочки' },
  { id: 'sum', label: 'Сумма долга' },
  { id: 'name', label: 'Клиент, А–Я' },
]

/** Narrows the report to an age and a query, and keeps each client's total honest. */
function select(rows: DebtRow[], age: AgingCode | null, query: string, sort: string) {
  const needle = query.toLowerCase()
  const digits = needle.replace(/\D/g, '').replace(/^(380|0)/, '')
  const found = rows.flatMap((row) => {
    const { name, contact_person: contact, phone } = row.client
    const matchesClient =
      `${name} ${contact}`.toLowerCase().includes(needle) ||
      (digits.length >= 4 && phone.replace(/\D/g, '').includes(digits))
    const invoices = row.invoices.filter(
      (invoice) =>
        (!age || agingOf(invoice.days_overdue) === age) &&
        (matchesClient || `${invoice.number} ${invoice.title}`.toLowerCase().includes(needle)),
    )
    if (!invoices.length) return []
    const total = invoices.reduce((sum, invoice) => sum + toMinor(invoice.balance), 0n)
    return [{ ...row, invoices, total }]
  })
  if (sort === 'sum') found.sort((a, b) => (a.total === b.total ? 0 : a.total < b.total ? 1 : -1))
  if (sort === 'name') found.sort((a, b) => a.client.name.localeCompare(b.client.name, 'ru'))
  return found.map(({ total, ...row }) => ({ ...row, outstanding: fromMinor(total) }))
}

function Overview({
  summary,
  age,
  onAge,
}: {
  summary: DebtsReport['summary']
  age: AgingCode | null
  onAge: (age: AgingCode | null) => void
}) {
  const share = Math.round(percent(summary.overdue, summary.outstanding))
  return (
    <Panel className="@container mb-3 md:mb-4">
      <div className="@4xl:grid @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Figures
          items={[
            {
              label: 'Клиенты должны',
              value: summary.outstanding,
              note: plural(summary.clients_count, 'клиент', 'клиента', 'клиентов'),
            },
            {
              label: 'Просрочено',
              value: summary.overdue,
              tone: 'danger',
              note: `${share}% долга`,
            },
            {
              label: 'Поступило',
              value: summary.received_this_month,
              tone: 'success',
              note: 'с начала месяца',
            },
          ]}
        />
        <div className="border-separator @max-4xl:border-t px-4 py-3 @4xl:border-l">
          <AgingBar aging={summary.aging} selected={age} />
          <div
            role="group"
            aria-label="Показать счета по сроку просрочки"
            className="-mx-2 mt-1.5 grid grid-cols-2 gap-x-1 @lg:grid-cols-4"
          >
            {summary.aging.map(({ code, amount, invoices }) => (
              <button
                key={code}
                type="button"
                disabled={!invoices}
                aria-pressed={age === code}
                aria-label={`${AGING[code].label}: ${plural(invoices, 'счёт', 'счёта', 'счетов')}`}
                onClick={() => onAge(age === code ? null : code)}
                className={cx(
                  'min-h-11 min-w-0 rounded-lg px-2 py-1 text-left transition-colors disabled:opacity-50',
                  age === code ? 'bg-accent-soft' : 'enabled:hover:bg-surface-secondary',
                  invoices > 0 && 'cursor-pointer',
                )}
              >
                <span className="text-muted flex items-center gap-1.5 text-xs">
                  <span
                    className="size-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: AGING[code].color }}
                  />
                  <span className="truncate">{AGING[code].short}</span>
                </span>
                <Money value={amount} className="block text-sm font-medium" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  )
}

const COLUMNS: Column<Invoice>[] = [
    {
      id: 'name',
      header: 'Клиент и счета',
      cell: (invoice) => (
        <div className="pl-7">
          <InvoiceName invoice={invoice} heading="title" />
        </div>
      ),
    },
    {
      id: 'due',
      header: 'Оплатить до',
      className: 'w-40',
      cell: (invoice) => <DueCell invoice={invoice} />,
    },
    {
      id: 'amount',
      header: 'Сумма',
      className: 'w-34 hidden @4xl:table-cell',
      align: 'right',
      cell: (invoice) => <MoneyCell value={invoice.amount} className="text-neutral-tone" />,
    },
    {
      id: 'paid',
      header: 'Оплачено',
      className: 'w-34 hidden @3xl:table-cell',
      align: 'right',
      cell: (invoice) => <MoneyCell value={invoice.paid_amount} className="text-neutral-tone" />,
    },
    {
      id: 'balance',
      header: 'Остаток',
      className: 'w-34',
      align: 'right',
      cell: (invoice) => <MoneyCell value={invoice.balance} className="font-medium" />,
    },
]

function ClientGroup({
  row,
  showManager,
  isOpen,
  onToggle,
}: {
  row: DebtRow
  showManager: boolean
  isOpen: boolean
  onToggle: () => void
}) {
  const { client } = row
  const peek = usePeek()
  const menu = useClientMenu()(client)
  const invoiceMenu = useInvoiceMenu()
  const events = useRowEvents(() => menu, onToggle)
  const oldest = Math.max(...row.invoices.map((invoice) => invoice.days_overdue))

  // The group line fills the same columns as its invoices, so the figures line up.
  const cells: Record<string, ReactNode> = {
    name: (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={`Счета клиента ${client.name}`}
          onClick={onToggle}
          className="text-muted hover:bg-default -ml-1.5 grid size-7 shrink-0 cursor-pointer place-items-center rounded-md transition-colors"
        >
          <ChevronRight className={cx('size-4 transition-transform', isOpen && 'rotate-90')} />
        </button>
        <span className="min-w-0">
          <PeekLink
            kind="client"
            id={client.id}
            className="hover:text-accent block truncate leading-5 font-semibold transition-colors"
          >
            {client.name}
          </PeekLink>
          <span className="text-muted block truncate text-xs">
            {[client.contact_person || client.phone, showManager && `ведёт ${row.manager.name}`]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
      </div>
    ),
    due: oldest ? (
      <span className="text-muted text-xs">до {days(oldest)} просрочки</span>
    ) : (
      <span className="text-muted text-xs">без просрочки</span>
    ),
    balance: <MoneyCell value={row.outstanding} className="font-semibold" />,
  }

  return (
    <tbody className="[&:not(:last-child)>tr:last-child>td]:border-b [&>tr>td]:border-separator">
      <tr
        {...events}
        className="bg-surface-secondary/70 hover:bg-surface-secondary cursor-pointer transition-colors"
      >
        {COLUMNS.map(({ id, className, align }) => (
          <td
            key={id}
            className={cx('cell h-13', align === 'right' && 'text-right', className, isOpen && 'border-b')}
          >
            {cells[id]}
          </td>
        ))}
        <td className={cx('cell', isOpen && 'border-b')}>
          <div className="flex items-center justify-end gap-1">
            {client.phone ? (
              <a
                href={telHref(client.phone)}
                aria-label={`Позвонить: ${client.name}, ${client.phone}`}
                className="text-muted hover:bg-default hover:text-foreground grid size-8 place-items-center rounded-lg transition-colors pointer-coarse:size-11"
              >
                <Phone className="size-4" aria-hidden />
              </a>
            ) : null}
            <MoreMenu {...menu} />
          </div>
        </td>
      </tr>
      {isOpen
        ? row.invoices.map((invoice) => (
            <Row
              key={invoice.id}
              row={invoice}
              columns={COLUMNS}
              menu={invoiceMenu}
              onOpen={() => peek.open('invoice', invoice.id)}
              quickAction={() => <PayButton invoice={invoice} />}
            />
          ))
        : null}
    </tbody>
  )
}

function ClientCard({ row, showManager }: { row: DebtRow; showManager: boolean }) {
  const { client } = row
  return (
    <Panel>
      <header className="border-separator flex items-center gap-2 border-b py-2.5 pr-3 pl-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">
            <PeekLink kind="client" id={client.id}>
              {client.name}
            </PeekLink>
          </h2>
          <p className="text-muted truncate text-sm">
            {[client.contact_person, showManager && row.manager.name]
              .filter(Boolean)
              .join(' · ') || client.phone}
          </p>
        </div>
        {row.invoices.length > 1 ? (
          <p className="shrink-0 text-right text-sm">
            <span className="text-muted block">Всего</span>
            <Money value={row.outstanding} className="font-semibold" />
          </p>
        ) : null}
        {client.phone ? (
          <a
            href={telHref(client.phone)}
            aria-label={`Позвонить: ${client.name}, ${client.phone}`}
            className="text-neutral-tone active:bg-surface-secondary grid size-11 shrink-0 place-items-center rounded-lg"
          >
            <Phone className="size-5" strokeWidth={1.8} />
          </a>
        ) : null}
      </header>
      <ul className="divide-separator divide-y">
        {row.invoices.map((invoice) => (
          <InvoiceListItem key={invoice.id} invoice={invoice} heading="title" hideStatus />
        ))}
      </ul>
    </Panel>
  )
}

export function DebtsPage() {
  const isOwner = useSession().data?.user?.role === 'owner'
  const isWide = useIsWide()
  const { createInvoice } = useActions()
  const { manager, filters } = useManagerFilter()
  const search = useSearchParam()
  const [ageParam, setAge] = useParam('age')
  const [sortParam, setSort] = useParam('sort')
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set())
  const debts = useDebts(manager)

  const age = ageParam in AGING ? (ageParam as AgingCode) : null
  const sort = SORTS.some((s) => s.id === sortParam) ? sortParam : SORTS[0].id
  const summary = debts.data?.summary
  const rows = select(debts.data?.clients ?? [], age, search.value, sort)
  const showManager = isOwner && !manager
  const allClosed = rows.length > 0 && rows.every((row) => closed.has(row.client.id))

  const toggle = (id: number) =>
    setClosed((previous) => {
      const next = new Set(previous)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <>
      <Toolbar
        title="Задолженности"
        search={{ label: 'Клиент, телефон или счёт', ...search }}
        filters={[
          {
            id: 'age',
            label: 'Давность долга',
            value: age ?? '',
            onChange: setAge,
            options: [
              { id: '', label: 'Любая давность' },
              ...Object.entries(AGING).map(([id, { label }]) => ({ id, label })),
            ],
            isInline: true,
          },
          ...filters,
        ]}
        sorting={{
          value: sort,
          onChange: (value) => setSort(value === SORTS[0].id ? '' : value),
          options: SORTS,
        }}
      >
        <Button
          isIconOnly
          variant="outline"
          isDisabled={!rows.length}
          aria-label={allClosed ? 'Развернуть всех клиентов' : 'Свернуть всех клиентов'}
          onPress={() =>
            setClosed(allClosed ? new Set() : new Set(rows.map((row) => row.client.id)))
          }
        >
          {allClosed ? <ChevronsUpDown /> : <ChevronsDownUp />}
        </Button>
        <Button onPress={() => createInvoice()}>
          <Plus />
          Новый счёт
        </Button>
      </Toolbar>

      {debts.isError && !debts.data ? (
        <Panel>
          <LoadError error={debts.error} retry={() => debts.refetch()} />
        </Panel>
      ) : !summary ? (
        <Panel>
          <RowsSkeleton rows={10} />
        </Panel>
      ) : (
        <div className={cx('transition-opacity', debts.isPlaceholderData && 'opacity-60')}>
          <Overview summary={summary} age={age} onAge={(code) => setAge(code ?? '')} />
          {!rows.length ? (
            <Panel>
              <EmptyNote
                icon={CircleCheckBig}
                title={search.value ? 'Ничего не нашлось' : 'Долгов нет'}
              >
                {search.value
                  ? 'Проверьте запрос или сбросьте фильтры.'
                  : age
                    ? 'В этой группе не осталось неоплаченных счетов.'
                    : 'Все выставленные счета оплачены.'}
              </EmptyNote>
            </Panel>
          ) : isWide ? (
            <Panel className="@container">
              <table
                aria-label="Задолженности по клиентам"
                className="w-full table-fixed border-separate border-spacing-0 text-sm"
              >
                <HeaderRow columns={COLUMNS} actionsClassName="w-24 @5xl:w-38" isSticky />
                {rows.map((row) => (
                  <ClientGroup
                    key={row.client.id}
                    row={row}
                    showManager={showManager}
                    isOpen={!closed.has(row.client.id)}
                    onToggle={() => toggle(row.client.id)}
                  />
                ))}
              </table>
            </Panel>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {rows.map((row) => (
                <ClientCard key={row.client.id} row={row} showManager={showManager} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}
