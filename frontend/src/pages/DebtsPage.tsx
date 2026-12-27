import { Button } from '@heroui/react'
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleCheckBig,
  Phone,
  Plus,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useDebts, useSession } from '@/api/queries'
import type { AgingCode, DebtRow, DebtsReport } from '@/api/types'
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
import { HeaderRow, quickActionSize, Row, useColumns, useRowEvents } from '@/components/DataTable'
import { MoreMenu } from '@/components/Menu'
import { Reveal } from '@/components/motion'
import { FiguresSkeleton } from '@/components/skeletons'
import { Toolbar } from '@/components/Toolbar'
import { useActions } from '@/features/actions'
import {
  type InvoiceColumn,
  invoiceColumns,
  InvoiceListItem,
  InvoiceName,
  PayButton,
} from '@/features/InvoiceTable'
import { telHref, useClientMenu, useInvoiceMenu } from '@/features/menus'
import { count, getLocale, type Message, t } from '@/i18n'
import { common, units } from '@/i18n/messages/common'
import { debts as texts, invoiceList } from '@/i18n/messages/lists'
import { shell } from '@/i18n/messages/shell'
import { days } from '@/lib/dates'
import { useManagerFilter } from '@/lib/filters'
import { useIsWide, useParam, usePeek, useSearchParam } from '@/lib/hooks'
import { AGING, agingOf } from '@/lib/labels'
import { compactMoney, fromMinor, percent, toMinor } from '@/lib/money'

const SORTS: { id: string; label: Message }[] = [
  { id: 'age', label: texts.sortAge },
  { id: 'sum', label: texts.sortSum },
  { id: 'name', label: invoiceList.clientAz },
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
  if (sort === 'name') found.sort((a, b) => a.client.name.localeCompare(b.client.name, getLocale()))
  return found.map(({ total, ...row }) => ({
    ...row,
    outstanding: fromMinor(total),
  }))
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
              label: t(texts.total),
              value: summary.outstanding,
              note: count(summary.clients_count, units.client),
            },
            {
              label: t(common.overdue),
              value: summary.overdue,
              tone: 'danger',
              note: t(common.shareOfDebt, { share }),
            },
            {
              label: t(common.received),
              value: summary.received_this_month,
              tone: 'success',
              note: t(texts.thisMonth),
            },
          ]}
        />
        <div className="border-separator px-4 pt-3 pb-1.5 @lg:py-3 @max-4xl:border-t @4xl:border-l">
          <AgingBar aging={summary.aging} selected={age} />
          <div
            role="group"
            aria-label={t(texts.showByAge)}
            className="-mx-1 mt-1.5 grid grid-cols-[repeat(4,auto)] @lg:-mx-2 @lg:grid-cols-4 @lg:gap-x-1"
          >
            {summary.aging.map(({ code, amount, invoices }) => (
              <button
                key={code}
                type="button"
                disabled={!invoices}
                aria-pressed={age === code}
                aria-label={`${t(AGING[code].label)}: ${count(invoices, units.invoice)}`}
                onClick={() => onAge(age === code ? null : code)}
                className={cx(
                  'min-h-11 min-w-0 rounded-lg px-1 py-1 text-left @lg:px-2 transition-colors disabled:opacity-50',
                  age === code ? 'bg-accent-soft' : 'enabled:hover:bg-surface-secondary',
                  invoices > 0 && 'cursor-pointer',
                )}
              >
                <span className="text-muted flex items-center gap-1.5 text-xs">
                  <span
                    className="size-2 shrink-0 rounded-[2px] @max-lg:hidden"
                    style={{ backgroundColor: AGING[code].color }}
                  />
                  <span className="truncate">{t(AGING[code].short)}</span>
                </span>
                <span className="block truncate text-sm font-medium @lg:hidden" title={amount}>
                  {compactMoney(amount)}
                </span>
                <Money value={amount} className="hidden text-sm font-medium @lg:block" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  )
}

// Invoices hang under their client, a step to the right of its name.
function debtColumns(): InvoiceColumn[] {
  const c = invoiceColumns()
  return [
    {
      id: 'name',
      header: t(texts.clientAndInvoices),
      size: 16,
      isText: true,
      cell: (invoice) => (
        <div className="pl-7">
          <InvoiceName invoice={invoice} heading="title" />
        </div>
      ),
    },
    {
      ...c.title,
      header: t(texts.clientAndInvoices),
      size: 17,
      step: 4,
      replaces: 'name',
      cell: (invoice) => <div className="pl-7">{c.title.cell(invoice)}</div>,
    },
    { ...c.number, step: 4 },
    { ...c.issued, step: 4 },
    { ...c.status, step: 3 },
    c.due,
    { ...c.dueDate, step: 5, replaces: 'due' },
    { ...c.dueState, step: 5 },
    { ...c.amount, step: 2 },
    { ...c.paid, step: 1 },
    c.balance,
  ]
}

function ClientGroup({
  row,
  columns,
  showManager,
  isOpen,
  onToggle,
}: {
  row: DebtRow
  columns: InvoiceColumn[]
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

  // With a column for the number there is room to tell about the client in one line.
  const isSplit = columns.some(({ id }) => id === 'number')
  const about = [
    client.contact_person || (isSplit ? '' : client.phone),
    isSplit && client.phone,
    showManager && t(texts.managedBy, { name: row.manager.name }),
  ]
    .filter(Boolean)
    .join(' · ')
  const overdue = (
    <span className="text-muted text-xs whitespace-nowrap">
      {oldest ? t(texts.overdueFor, { days: days(oldest) }) : t(texts.notOverdue)}
    </span>
  )
  // The group line fills the same columns as its invoices, so the figures line up.
  const cells: Record<string, ReactNode> = {
    [isSplit ? 'title' : 'name']: (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={t(texts.invoicesOf, { client: client.name })}
          onClick={onToggle}
          className="text-muted hover:bg-default -ml-1.5 grid size-7 shrink-0 cursor-pointer place-items-center rounded-md transition-colors"
        >
          <ChevronRight className={cx('size-4 transition-transform', isOpen && 'rotate-90')} />
        </button>
        <span className={cx('min-w-0', isSplit && 'flex items-baseline gap-3')}>
          <PeekLink
            kind="client"
            id={client.id}
            className={cx(
              'hover:text-accent block truncate leading-5 font-semibold transition-colors',
              isSplit && 'max-w-4/5 shrink-0',
            )}
          >
            {client.name}
          </PeekLink>
          <span className="text-muted block truncate text-xs">{about}</span>
        </span>
      </div>
    ),
    due: overdue,
    dueState: overdue,
    balance: <MoneyCell value={row.outstanding} className="font-semibold" />,
  }

  return (
    <tbody className="[&:not(:last-child)>tr:last-child>td]:border-b [&>tr>td]:border-separator">
      <tr
        {...events}
        className="bg-surface-secondary/70 hover:bg-surface-secondary cursor-pointer transition-colors"
      >
        {columns
          .filter(({ id }) => !isSplit || (id !== 'number' && id !== 'issued'))
          .map(({ id, align }) => (
            <td
              key={id}
              colSpan={id === 'title' ? 3 : undefined}
              className={cx('cell h-13', align === 'right' && 'text-right', isOpen && 'border-b')}
            >
              {cells[id]}
            </td>
          ))}
        <td className={cx('cell', isOpen && 'border-b')}>
          <div className="flex items-center justify-end gap-1">
            {client.phone ? (
              <a
                href={telHref(client.phone)}
                aria-label={t(common.callClient, { client: client.name, phone: client.phone })}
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
              className="motion-safe:animate-appear"
              columns={columns}
              menu={invoiceMenu}
              onOpen={() => peek.open('invoice', invoice.id)}
              quickAction={() => <PayButton invoice={invoice} />}
            />
          ))
        : null}
    </tbody>
  )
}

function DebtsTable({
  rows,
  showManager,
  isOpen,
  onToggle,
}: {
  rows: DebtRow[]
  showManager: boolean
  isOpen: (client: number) => boolean
  onToggle: (client: number) => void
}) {
  const { ref, columns, colgroup } = useColumns(debtColumns(), quickActionSize)
  return (
    <Panel className="@container">
      <table
        ref={ref}
        aria-label={t(texts.byClient)}
        className="w-full table-fixed border-separate border-spacing-0 text-sm"
      >
        {colgroup}
        <HeaderRow columns={columns.map((column) => ({ ...column, sort: undefined }))} isSticky />
        {rows.map((row) => (
          <ClientGroup
            key={row.client.id}
            row={row}
            columns={columns}
            showManager={showManager}
            isOpen={isOpen(row.client.id)}
            onToggle={() => onToggle(row.client.id)}
          />
        ))}
      </table>
    </Panel>
  )
}

/** A debtor on a phone: one line to act on, or one line that unfolds into invoices. */
function DebtorItem({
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
  const { client, invoices } = row
  const menu = useClientMenu()(client)
  const events = useRowEvents(() => menu, onToggle)
  if (invoices.length === 1) {
    return <InvoiceListItem invoice={invoices[0]} heading="client" showManager={showManager} />
  }
  const oldest = Math.max(...invoices.map((invoice) => invoice.days_overdue))
  return (
    <li>
      <div
        {...events}
        className="active:bg-surface-secondary flex items-center gap-2 py-2 pr-2.5 pl-4 text-sm"
      >
        <div className="min-w-0 flex-1">
          <PeekLink kind="client" id={client.id} className="block truncate font-medium">
            {client.name}
          </PeekLink>
          <p className="text-muted truncate text-xs leading-5">
            {count(invoices.length, units.invoice)}
            {oldest ? (
              <span className="text-danger-tone font-medium">
                {' '}
                · {t(texts.overdueFor, { days: days(oldest) })}
              </span>
            ) : (
              ` · ${t(texts.notOverdue)}`
            )}
            {showManager ? ` · ${row.manager.name}` : ''}
          </p>
        </div>
        <Money value={row.outstanding} className="font-semibold" />
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={t(texts.invoicesOf, { client: client.name })}
          onClick={onToggle}
          className="text-muted grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg"
        >
          <ChevronDown className={cx('size-5 transition-transform', isOpen && 'rotate-180')} />
        </button>
      </div>
      <Reveal isOpen={isOpen}>
        <ul className="bg-surface-secondary divide-separator border-separator divide-y border-t">
          {invoices.map((invoice) => (
            <InvoiceListItem key={invoice.id} invoice={invoice} heading="title" />
          ))}
          {client.phone ? (
            <li>
              <a
                href={telHref(client.phone)}
                className="text-accent flex h-11 items-center gap-2 px-4 text-sm font-medium"
              >
                <Phone className="size-4" aria-hidden />
                {t(texts.callNumber, { phone: client.phone })}
              </a>
            </li>
          ) : null}
        </ul>
      </Reveal>
    </li>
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
  // Unfolded on wide screens and folded on phones, except for the clients flipped by hand.
  const [flipped, setFlipped] = useState<ReadonlySet<number>>(new Set())
  const debts = useDebts(manager)

  const age = ageParam in AGING ? (ageParam as AgingCode) : null
  const sort = SORTS.some((s) => s.id === sortParam) ? sortParam : SORTS[0].id
  const summary = debts.data?.summary
  const rows = select(debts.data?.clients ?? [], age, search.value, sort)
  const showManager = isOwner && !manager
  const allClosed = rows.length > 0 && rows.every((row) => flipped.has(row.client.id))

  const toggle = (id: number) =>
    setFlipped((previous) => {
      const next = new Set(previous)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <>
      <Toolbar
        title={t(shell.debts)}
        search={{ label: t(texts.search), ...search }}
        filters={[
          {
            id: 'age',
            label: t(texts.debtAge),
            value: age ?? '',
            onChange: setAge,
            options: [
              { id: '', label: t(texts.anyAge) },
              ...Object.entries(AGING).map(([id, { label }]) => ({
                id,
                label: t(label),
              })),
            ],
            isInline: true,
          },
          ...filters,
        ]}
        sorting={{
          value: sort,
          onChange: (value) => setSort(value === SORTS[0].id ? '' : value),
          options: SORTS.map(({ id, label }) => ({ id, label: t(label) })),
        }}
      >
        <Button
          isIconOnly
          variant="outline"
          isDisabled={!rows.length}
          aria-label={t(allClosed ? texts.expandAll : texts.collapseAll)}
          onPress={() =>
            setFlipped(allClosed ? new Set() : new Set(rows.map((row) => row.client.id)))
          }
        >
          {allClosed ? <ChevronsUpDown /> : <ChevronsDownUp />}
        </Button>
        <Button onPress={() => createInvoice()}>
          <Plus />
          {t(common.newInvoice)}
        </Button>
      </Toolbar>

      {debts.isError && !debts.data ? (
        <Panel>
          <LoadError error={debts.error} retry={() => debts.refetch()} />
        </Panel>
      ) : !summary ? (
        <div className="grid gap-3 md:gap-4">
          <FiguresSkeleton count={3} />
          <Panel>
            <RowsSkeleton rows={8} />
          </Panel>
        </div>
      ) : (
        <div className={cx('transition-opacity', debts.isPlaceholderData && 'opacity-60')}>
          <Overview summary={summary} age={age} onAge={(code) => setAge(code ?? '')} />
          {!rows.length ? (
            <Panel>
              <EmptyNote
                icon={CircleCheckBig}
                title={t(search.value ? common.nothingFound : texts.empty)}
              >
                {t(search.value ? texts.checkSearch : age ? texts.emptyAge : texts.allPaid)}
              </EmptyNote>
            </Panel>
          ) : isWide ? (
            <DebtsTable
              rows={rows}
              showManager={showManager}
              isOpen={(id) => !flipped.has(id)}
              onToggle={toggle}
            />
          ) : (
            <Panel>
              <ul className="divide-separator divide-y">
                {rows.map((row) => (
                  <DebtorItem
                    key={row.client.id}
                    row={row}
                    showManager={showManager}
                    isOpen={flipped.has(row.client.id)}
                    onToggle={() => toggle(row.client.id)}
                  />
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}
    </>
  )
}
