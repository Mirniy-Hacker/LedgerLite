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
export function PayButton({ invoice, className }: { invoice: Invoice; className?: string }) {
  const { pay } = useActions()
  return (
    <Button
      size="sm"
      variant="outline"
      aria-label={`Внести оплату по счёту № ${invoice.number}`}
      className={cx(
        'text-accent-soft-foreground min-w-8 px-0 @5xl:px-2.5 max-md:bg-accent-soft max-md:border-transparent',
        className,
      )}
      onPress={() => pay(invoice)}
    >
      <HandCoins />
      <span className="hidden @5xl:inline">Оплата</span>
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

/** A row of the phone list: the same facts, the same fixed place for the action. */
export function InvoiceListItem({
  invoice,
  heading,
  showManager,
  hideStatus,
}: {
  invoice: Invoice
  heading: Heading
  showManager?: boolean
  hideStatus?: boolean
}) {
  const peek = usePeek()
  const menu = useInvoiceMenu()(invoice)
  const events = useRowEvents(
    () => menu,
    () => peek.open('invoice', invoice.id),
  )
  const open = isOpenInvoice(invoice)
  const secondary = heading === 'client' ? invoice.title : `№ ${invoice.number}`
  return (
    <li
      {...events}
      className="active:bg-surface-secondary grid grid-cols-[minmax(0,1fr)_auto_2.75rem] items-center gap-x-3 py-3 pr-3 pl-4 [-webkit-touch-callout:none]"
    >
      <div className="min-w-0 self-start">
        <PeekLink kind="invoice" id={invoice.id} className="line-clamp-2 font-medium">
          {heading === 'client' ? invoice.client.name : invoice.title}
        </PeekLink>
        <p className="text-muted mt-0.5 truncate text-sm">
          {secondary}
          {showManager ? ` · ${invoice.manager.name}` : null}
        </p>
      </div>
      <div className="self-start text-right">
        <Money value={open ? invoice.balance : invoice.amount} className="block font-semibold" />
        {invoice.status === 'partial' ? (
          <p className="text-muted mt-0.5 text-sm">
            из <Money value={invoice.amount} />
          </p>
        ) : null}
      </div>
      <div className="col-start-3 row-start-1 self-start">
        {open ? (
          <PayButton invoice={invoice} className="size-11!" />
        ) : (
          <MoreMenu {...menu} className="size-11" />
        )}
      </div>
      <div className="col-span-3 row-start-2 mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
        {hideStatus ? null : <StatusChip status={invoice.status} />}
        {open ? <DueLabel invoice={invoice} /> : null}
      </div>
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
