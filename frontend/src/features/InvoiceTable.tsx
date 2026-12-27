import { Button } from '@heroui/react'
import { HandCoins } from 'lucide-react'
import type { Invoice } from '@/api/types'
import { cx, DueLabel, Money, MoneyCell, PeekLink, StatusChip } from '@/components/bits'
import { type Column, DataTable, type Sorting, useRowEvents } from '@/components/DataTable'
import { MoreMenu } from '@/components/Menu'
import { dueHint, formatDate } from '@/lib/dates'
import { useIsWide, usePeek } from '@/lib/hooks'
import { STATUS } from '@/lib/labels'
import { useActions } from './actions'
import { isOpenInvoice, useInvoiceMenu } from './menus'

/** Icon only in tight places, with a caption where the table is wide. */
export function PayButton({
  invoice,
  isIcon,
  className,
}: {
  invoice: Invoice
  isIcon?: boolean
  className?: string
}) {
  const { pay } = useActions()
  return (
    <Button
      size="sm"
      variant="outline"
      aria-label={`Внести оплату по счёту № ${invoice.number}`}
      className={cx(
        'text-accent-soft-foreground bg-accent-soft hover:bg-accent-soft-hover min-w-8 border-transparent px-0',
        !isIcon && '@5xl:px-2.5',
        className,
      )}
      onPress={() => pay(invoice)}
    >
      <HandCoins />
      {isIcon ? null : <span className="hidden @5xl:inline">Оплата</span>}
    </Button>
  )
}

export function DueCell({ invoice }: { invoice: Invoice }) {
  if (!isOpenInvoice(invoice)) {
    return (
      <span className="text-muted">
        {formatDate(invoice.due_on)}
        {/* Where there is no room for the status column. */}
        <span className="block text-xs @3xl:hidden">{STATUS[invoice.status].label}</span>
      </span>
    )
  }
  return (
    <>
      <span className="block leading-5">{formatDate(invoice.due_on)}</span>
      <span
        className={cx(
          'block truncate text-xs',
          invoice.days_overdue > 0 ? 'text-danger-tone font-medium' : 'text-muted',
        )}
      >
        {dueHint(invoice.due_on, invoice.days_overdue)}
      </span>
    </>
  )
}

export function InvoiceName({ invoice, heading }: { invoice: Invoice; heading: Heading }) {
  const byClient = heading === 'client'
  return (
    <>
      <PeekLink
        kind="invoice"
        id={invoice.id}
        className="hover:text-accent block truncate leading-5 font-medium transition-colors"
      >
        {byClient ? invoice.client.name : invoice.title}
      </PeekLink>
      <span className="text-muted block truncate text-xs">
        № {invoice.number}
        {byClient ? ` · ${invoice.title}` : ` · от ${formatDate(invoice.issued_on)}`}
      </span>
    </>
  )
}

type Heading = 'client' | 'title'

function columnsFor(heading: Heading, showManager: boolean): Column<Invoice>[] {
  const columns: (Column<Invoice> | false)[] = [
    {
      id: 'name',
      header: heading === 'client' ? 'Клиент и счёт' : 'Счёт',
      sort: heading === 'client' ? 'client' : undefined,
      sortFirst: 'asc',
      cell: (invoice) => <InvoiceName invoice={invoice} heading={heading} />,
    },
    showManager && {
      id: 'manager',
      header: 'Менеджер',
      className: 'w-38 hidden @6xl:table-cell',
      cell: (invoice) => (
        <span className="text-neutral-tone block truncate">{invoice.manager.name}</span>
      ),
    },
    {
      id: 'status',
      header: 'Статус',
      className: 'w-41 hidden @3xl:table-cell',
      cell: (invoice) => <StatusChip status={invoice.status} />,
    },
    {
      id: 'due',
      header: 'Оплатить до',
      className: 'w-42',
      sort: 'due_on',
      sortFirst: 'asc',
      cell: (invoice) => <DueCell invoice={invoice} />,
    },
    {
      id: 'amount',
      header: 'Сумма',
      className: 'w-34 hidden @4xl:table-cell',
      align: 'right',
      sort: 'amount',
      cell: (invoice) => <MoneyCell value={invoice.amount} className="text-neutral-tone" />,
    },
    {
      id: 'balance',
      header: 'Остаток',
      className: 'w-34',
      align: 'right',
      sort: 'balance',
      cell: (invoice) => <MoneyCell value={invoice.balance} className="font-semibold" />,
    },
  ]
  return columns.filter((column) => !!column)
}

/** What matters about an invoice right now, in a couple of words. */
function InvoiceState({ invoice }: { invoice: Invoice }) {
  if (!isOpenInvoice(invoice)) {
    return (
      <span className={invoice.status === 'paid' ? 'text-success-tone' : 'text-refund-tone'}>
        {STATUS[invoice.status].label}
      </span>
    )
  }
  return <DueLabel invoice={invoice} />
}

/** An invoice in two lines, for phones, side panels and the overview. */
export function InvoiceListItem({
  invoice,
  heading,
  showManager,
}: {
  invoice: Invoice
  heading: Heading
  showManager?: boolean
}) {
  const peek = usePeek()
  const menu = useInvoiceMenu()(invoice)
  const events = useRowEvents(
    () => menu,
    () => peek.open('invoice', invoice.id),
  )
  const open = isOpenInvoice(invoice)
  const state = <InvoiceState invoice={invoice} />
  return (
    <li
      {...events}
      className="hover:bg-surface-secondary active:bg-surface-secondary flex cursor-pointer items-center gap-2 py-2 pr-2.5 pl-4 text-sm transition-colors [-webkit-touch-callout:none] md:pl-5"
    >
      <div className="min-w-0 flex-1">
        <PeekLink kind="invoice" id={invoice.id} className="block truncate font-medium">
          {heading === 'client' ? invoice.client.name : invoice.title}
        </PeekLink>
        <p className="text-muted truncate text-xs leading-5">
          <span className="@2xl:hidden">{state} · </span>
          {heading === 'client' ? (
            <>
              <span className="hidden @2xl:inline">№ {invoice.number} · </span>
              {invoice.title}
            </>
          ) : (
            `№ ${invoice.number}`
          )}
          {showManager ? ` · ${invoice.manager.name}` : ''}
        </p>
      </div>
      <div className="hidden w-44 shrink-0 truncate text-[0.8125rem] @2xl:block">{state}</div>
      <div className="shrink-0 text-right @2xl:w-32">
        <Money
          value={open ? invoice.balance : invoice.amount}
          className={cx('block font-semibold', !open && 'text-neutral-tone')}
        />
        {invoice.status === 'partial' ? (
          <p className="text-muted text-xs leading-5">
            из <Money value={invoice.amount} />
          </p>
        ) : null}
      </div>
      {open ? (
        <PayButton invoice={invoice} isIcon className="size-8! pointer-coarse:size-11!" />
      ) : (
        <MoreMenu {...menu} className="pointer-coarse:size-11" />
      )}
    </li>
  )
}

export function InvoiceTable({
  invoices,
  heading,
  showManager = false,
  sorting,
  isSticky,
}: {
  invoices: Invoice[]
  heading: Heading
  showManager?: boolean
  sorting?: Sorting
  isSticky?: boolean
}) {
  const isWide = useIsWide()
  const peek = usePeek()
  const menu = useInvoiceMenu()

  if (!isWide) {
    return (
      <ul className="divide-separator divide-y">
        {invoices.map((invoice) => (
          <InvoiceListItem
            key={invoice.id}
            invoice={invoice}
            heading={heading}
            showManager={showManager}
          />
        ))}
      </ul>
    )
  }
  return (
    <div className="@container">
      <DataTable
        label="Счета"
        columns={columnsFor(heading, showManager)}
        rows={invoices}
        rowKey={(invoice) => invoice.id}
        sorting={sorting}
        menu={menu}
        onOpen={(invoice) => peek.open('invoice', invoice.id)}
        quickAction={(invoice) => (isOpenInvoice(invoice) ? <PayButton invoice={invoice} /> : null)}
        isSticky={isSticky}
      />
    </div>
  )
}
