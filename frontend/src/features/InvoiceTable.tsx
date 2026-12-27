import { Button } from '@heroui/react'
import { HandCoins } from 'lucide-react'
import type { Invoice } from '@/api/types'
import { cx, DueLabel, Money, MoneyCell, PeekLink, StatusChip } from '@/components/bits'
import { type Column, DataTable, type Sorting, useRowEvents } from '@/components/DataTable'
import { MoreMenu } from '@/components/Menu'
import { rich, t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { invoiceList } from '@/i18n/messages/lists'
import { dueHint, formatDate } from '@/lib/dates'
import { useIsWide, usePeek } from '@/lib/hooks'
import { STATUS } from '@/lib/labels'
import { useActions } from './actions'
import { isOpenInvoice, telHref, useInvoiceMenu } from './menus'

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
      aria-label={t(invoiceList.payInvoice, { number: invoice.number })}
      className={cx(
        'text-accent-soft-foreground bg-accent-soft hover:bg-accent-soft-hover min-w-8 border-transparent px-0',
        !isIcon && '@5xl:px-2.5',
        className,
      )}
      onPress={() => pay(invoice)}
    >
      <HandCoins />
      {isIcon ? null : <span className="hidden @5xl:inline">{t(invoiceList.pay)}</span>}
    </Button>
  )
}

const dueTone = (invoice: Invoice) =>
  invoice.days_overdue > 0 ? 'text-danger-tone font-medium' : 'text-muted'

export function PhoneLink({ phone }: { phone: string }) {
  if (!phone) return <span className="text-muted">—</span>
  return (
    <a
      href={telHref(phone)}
      className="text-neutral-tone hover:text-accent whitespace-nowrap tabular-nums transition-colors"
    >
      {phone}
    </a>
  )
}

export function DueCell({ invoice }: { invoice: Invoice }) {
  if (!isOpenInvoice(invoice)) {
    return <span className="text-muted">{formatDate(invoice.due_on)}</span>
  }
  return (
    <>
      <span className="block leading-5">{formatDate(invoice.due_on)}</span>
      <span className={cx('block truncate text-xs', dueTone(invoice))}>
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
        <span title={byClient ? undefined : invoice.title}>
          {byClient ? invoice.client.name : invoice.title}
        </span>
      </PeekLink>
      <span className="text-muted block truncate text-xs">
        {byClient
          ? `${t(common.numberOf, { number: invoice.number })} · ${invoice.title}`
          : t(invoiceList.numberAndDate, {
              number: invoice.number,
              date: formatDate(invoice.issued_on),
            })}
      </span>
    </>
  )
}

type Heading = 'client' | 'title'
export type InvoiceColumn = Column<Invoice>

const quiet = 'text-neutral-tone'

const Text = ({ children, className }: { children: string; className?: string }) => (
  <span className={cx('block truncate', className)} title={children}>
    {children}
  </span>
)

const nameLink = 'hover:text-accent block truncate leading-5 font-medium transition-colors'

/** The columns every list of invoices is made of; a list says in which step each one joins. */
export const invoiceColumns = () =>
  ({
    number: {
      id: 'number',
      header: t(invoiceList.number),
      size: 7,
      cell: (invoice) => <span className={cx(quiet, 'tabular-nums')}>{invoice.number}</span>,
    },
    title: {
      id: 'title',
      header: t(invoiceList.description),
      size: 15,
      isText: true,
      cell: (invoice) => (
        <PeekLink kind="invoice" id={invoice.id} className={nameLink}>
          <span title={invoice.title}>{invoice.title}</span>
        </PeekLink>
      ),
    },
    issued: {
      id: 'issued',
      header: t(invoiceList.issuedOn),
      size: 7.5,
      sort: 'issued_on',
      cell: (invoice) => (
        <span className={cx(quiet, 'whitespace-nowrap')}>{formatDate(invoice.issued_on)}</span>
      ),
    },
    status: {
      id: 'status',
      header: t(common.status),
      size: 10.25,
      cell: (invoice) => <StatusChip status={invoice.status} />,
    },
    due: {
      id: 'due',
      header: t(common.payBy),
      size: 10.75,
      sort: 'due_on',
      sortFirst: 'asc',
      cell: (invoice) => <DueCell invoice={invoice} />,
    },
    dueDate: {
      id: 'dueDate',
      header: t(common.payBy),
      size: 8,
      sort: 'due_on',
      sortFirst: 'asc',
      cell: (invoice) => (
        <span className={cx('whitespace-nowrap', !isOpenInvoice(invoice) && 'text-muted')}>
          {formatDate(invoice.due_on)}
        </span>
      ),
    },
    dueState: {
      id: 'dueState',
      header: t(invoiceList.timeLeft),
      size: 11.25,
      cell: (invoice) =>
        isOpenInvoice(invoice) ? (
          <span className={cx('whitespace-nowrap', dueTone(invoice))}>
            {dueHint(invoice.due_on, invoice.days_overdue)}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    amount: {
      id: 'amount',
      header: t(common.amount),
      size: 8.5,
      align: 'right',
      sort: 'amount',
      cell: (invoice) => <MoneyCell value={invoice.amount} className={quiet} />,
    },
    paid: {
      id: 'paid',
      header: t(common.paid),
      size: 8.5,
      align: 'right',
      cell: (invoice) => <MoneyCell value={invoice.paid_amount} className={quiet} />,
    },
    balance: {
      id: 'balance',
      header: t(common.balance),
      size: 8.5,
      align: 'right',
      sort: 'balance',
      cell: (invoice) => <MoneyCell value={invoice.balance} className="font-semibold" />,
    },
  }) satisfies Record<string, InvoiceColumn>

function allColumns(showManager: boolean): InvoiceColumn[] {
  const c = invoiceColumns()
  const columns: (InvoiceColumn | false)[] = [
    {
      id: 'name',
      header: t(invoiceList.clientAndInvoice),
      size: 14,
      isText: true,
      sort: 'client',
      sortFirst: 'asc',
      cell: (invoice) => <InvoiceName invoice={invoice} heading="client" />,
    },
    {
      id: 'client',
      header: t(common.client),
      size: 14,
      isText: true,
      sort: 'client',
      sortFirst: 'asc',
      step: 4,
      replaces: 'name',
      cell: (invoice) => (
        <PeekLink kind="invoice" id={invoice.id} className={nameLink}>
          <span title={invoice.client.name}>{invoice.client.name}</span>
        </PeekLink>
      ),
    },
    { ...c.number, step: 4 },
    { ...c.title, step: 4, cell: (invoice) => <Text className={quiet}>{invoice.title}</Text> },
    showManager && {
      id: 'manager',
      header: t(common.manager),
      size: 9.5,
      isText: true,
      step: 3,
      cell: (invoice) => <Text className={quiet}>{invoice.manager.name}</Text>,
    },
    {
      id: 'phone',
      header: t(common.phone),
      size: 11,
      step: 8,
      cell: (invoice) => <PhoneLink phone={invoice.client.phone} />,
    },
    { ...c.issued, step: 6 },
    { ...c.status, step: 1 },
    c.due,
    { ...c.dueDate, step: 7, replaces: 'due' },
    { ...c.dueState, step: 7 },
    { ...c.amount, step: 2 },
    { ...c.paid, step: 5 },
    c.balance,
  ]
  return columns.filter((column) => !!column)
}

const compactTitle = (): InvoiceColumn => ({
  id: 'name',
  header: t(common.invoice),
  size: 12,
  isText: true,
  cell: (invoice) => <InvoiceName invoice={invoice} heading="title" />,
})

/** Within one client: no client, no phone, the purpose leads. */
function ofClientColumns(): InvoiceColumn[] {
  const c = invoiceColumns()
  return [
    compactTitle(),
    { ...c.title, step: 3, replaces: 'name' },
    { ...c.number, step: 3 },
    { ...c.issued, step: 3 },
    { ...c.status, step: 1 },
    c.due,
    { ...c.dueDate, step: 5, replaces: 'due' },
    { ...c.dueState, step: 5 },
    { ...c.amount, step: 2 },
    { ...c.paid, step: 4 },
    c.balance,
  ]
}

/** Nothing left to pay, so only what it was, when and for how much. */
function closedColumns(): InvoiceColumn[] {
  const c = invoiceColumns()
  return [
    compactTitle(),
    { ...c.title, step: 2, replaces: 'name' },
    { ...c.number, step: 2 },
    { ...c.issued, step: 2 },
    c.status,
    { ...c.dueDate, step: 1 },
    c.amount,
  ]
}

/** What matters about an invoice right now, in a couple of words. */
function InvoiceState({ invoice }: { invoice: Invoice }) {
  if (!isOpenInvoice(invoice)) {
    return (
      <span className={invoice.status === 'paid' ? 'text-success-tone' : 'text-refund-tone'}>
        {t(STATUS[invoice.status].label)}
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
  const isClient = heading === 'client'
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
        <p className={cx('text-muted truncate text-xs leading-5', isClient && '@4xl:hidden')}>
          <span className="@2xl:hidden">{state} · </span>
          {heading === 'client' ? (
            <>
              <span className="hidden @2xl:inline">
                {t(common.numberOf, { number: invoice.number })} ·{' '}
              </span>
              {invoice.title}
            </>
          ) : (
            t(common.numberOf, { number: invoice.number })
          )}
          {showManager ? ` · ${invoice.manager.name}` : ''}
        </p>
      </div>
      {isClient ? (
        <>
          <p className="text-neutral-tone hidden min-w-0 flex-1 truncate @4xl:block">
            {invoice.title}
          </p>
          <p className="text-muted hidden w-22 shrink-0 tabular-nums @4xl:block">
            {invoice.number}
          </p>
        </>
      ) : null}
      <div className="hidden w-40 shrink-0 @6xl:block">
        <StatusChip status={invoice.status} />
      </div>
      <div className="hidden w-44 shrink-0 truncate text-[0.8125rem] @2xl:block">{state}</div>
      <div className="shrink-0 text-right @2xl:w-32">
        <Money
          value={open ? invoice.balance : invoice.amount}
          className={cx('block font-semibold', !open && 'text-neutral-tone')}
        />
        {invoice.status === 'partial' ? (
          <p className="text-muted text-xs leading-5">
            {rich(invoiceList.ofAmount, { amount: <Money value={invoice.amount} /> })}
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
  isClosed = false,
  sorting,
  isSticky,
}: {
  invoices: Invoice[]
  heading: Heading
  showManager?: boolean
  /** Only paid and refunded ones. */
  isClosed?: boolean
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
        label={t(common.invoices)}
        columns={
          isClosed
            ? closedColumns()
            : heading === 'title'
              ? ofClientColumns()
              : allColumns(showManager)
        }
        rows={invoices}
        rowKey={(invoice) => invoice.id}
        sorting={sorting}
        menu={menu}
        onOpen={(invoice) => peek.open('invoice', invoice.id)}
        quickAction={
          isClosed
            ? undefined
            : (invoice) => (isOpenInvoice(invoice) ? <PayButton invoice={invoice} /> : null)
        }
        isSticky={isSticky}
      />
    </div>
  )
}
