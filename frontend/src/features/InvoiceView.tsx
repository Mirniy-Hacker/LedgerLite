import { Button } from '@heroui/react'
import { Ban } from 'lucide-react'
import type { ReactNode } from 'react'
import { ApiError } from '@/api/http'
import { useInvoice } from '@/api/queries'
import type { InvoiceDetail, Payment } from '@/api/types'
import {
  ActionRow,
  cx,
  LiveMoney,
  LoadError,
  Money,
  MoneyCell,
  NotFoundNote,
  Panel,
  PanelHeader,
  StatusChip,
} from '@/components/bits'
import { CardTabs } from '@/components/CardTabs'
import { PayoffChart } from '@/components/charts'
import { type Column, HeaderRow, useColumns } from '@/components/DataTable'
import { MoreMenu } from '@/components/Menu'
import { CardSkeleton } from '@/components/skeletons'
import { count, t } from '@/i18n'
import { common, units } from '@/i18n/messages/common'
import { invoiceCard } from '@/i18n/messages/invoice'
import { dueHint, formatDate, todayIso } from '@/lib/dates'
import { useIsPanoramic, useIsWide } from '@/lib/hooks'
import { methodLabel } from '@/lib/labels'
import { formatMoney, percent, toMinor } from '@/lib/money'
import { useActions } from './actions'
import { InvoiceTable } from './InvoiceTable'
import {
  activePayments,
  balancesAfter,
  ClientFacts,
  History,
  InvoiceActions,
  InvoiceHead,
  invoiceTabs,
  NoPayments,
  PaidBar,
  useOtherInvoices,
} from './invoiceParts'
import { isOpenInvoice, useInvoiceMenu } from './menus'

function Summary({ invoice }: { invoice: InvoiceDetail }) {
  const menu = useInvoiceMenu({ inCard: true })(invoice)
  const isOpen = isOpenInvoice(invoice)
  const isRefunded = invoice.status === 'refunded'
  const share = percent(invoice.paid_amount, invoice.amount)

  return (
    <Panel className="@container">
      <div className="@[80rem]:grid @[80rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 md:px-5">
          <div className="min-w-0 @3xl:flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <StatusChip status={invoice.status} />
              <span className="text-muted text-sm">
                {t(common.invoiceNumber, { number: invoice.number })}
              </span>
            </div>
            <h1 className="mt-2 text-lg leading-snug font-semibold tracking-tight md:text-xl">
              {invoice.title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isOpen ? <InvoiceActions invoice={invoice} /> : null}
            <MoreMenu {...menu} className="-mr-1" />
          </div>
        </div>
        <dl className="bg-separator border-separator grid grid-cols-2 gap-px *:content-center @max-[80rem]:border-t @xl:grid-cols-4 @[80rem]:border-l">
          <Fact
            label={
              isOpen
                ? t(invoiceCard.left)
                : isRefunded
                  ? t(invoiceCard.refundedOn)
                  : t(common.balance)
            }
            note={
              isOpen ? t(invoiceCard.shareOfAmount, { share: 100 - Math.floor(share) }) : undefined
            }
          >
            {isOpen || isRefunded ? (
              <LiveMoney value={isOpen ? invoice.balance : invoice.paid_amount} />
            ) : (
              <span className="text-success-tone">{t(common.paid)}</span>
            )}
          </Fact>
          <Fact
            label={t(common.paid)}
            note={t(invoiceCard.shareOfAmount, { share: Math.floor(share) })}
          >
            <LiveMoney value={invoice.paid_amount} />
          </Fact>
          <Fact
            label={t(invoiceCard.invoiceAmount)}
            note={t(invoiceCard.issuedOn, { date: formatDate(invoice.issued_on) })}
          >
            <Money value={invoice.amount} />
          </Fact>
          <Fact
            label={t(common.payBy)}
            note={
              isOpen ? (
                <span className={cx(invoice.days_overdue > 0 && 'text-danger-tone font-medium')}>
                  {dueHint(invoice.due_on, invoice.days_overdue)}
                </span>
              ) : undefined
            }
          >
            {formatDate(invoice.due_on)}
          </Fact>
        </dl>
      </div>
      <PaidBar invoice={invoice} className="h-1.5" />
    </Panel>
  )
}

function Fact({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-surface min-w-0 px-4 py-3 md:first:pl-5 @4xl:px-5">
      <dt className="text-muted text-[0.8125rem]">{label}</dt>
      <dd className="mt-0.5 leading-tight font-semibold tracking-tight tabular-nums @4xl:text-xl">
        {children}
      </dd>
      {/* An empty line keeps the figures of all the cells level. */}
      <dd className="text-muted mt-1 text-xs">{note ?? '\u00a0'}</dd>
    </div>
  )
}

/** How the debt went down, payment by payment, against the due date. */
function Payoff({ invoice }: { invoice: InvoiceDetail }) {
  const left = balancesAfter(invoice)
  const steps = activePayments(invoice)
    .sort((a, b) => a.paid_on.localeCompare(b.paid_on) || a.id - b.id)
    .map(({ id, paid_on, amount }) => ({
      id,
      date: paid_on,
      amount,
      left: left.get(id)!,
    }))
  if (!steps.length) return null
  const isOpen = isOpenInvoice(invoice)
  return (
    <Panel className="flex max-h-[clamp(20rem,50dvh,38rem)] flex-1 flex-col overflow-visible">
      <PanelHeader title={t(invoiceCard.payoff)} note={t(invoiceCard.balanceByDay)} />
      <PayoffChart
        className="min-h-[clamp(10rem,24dvh,20rem)] flex-1 px-4 pt-3 pb-4 md:px-5"
        amount={invoice.amount}
        issuedOn={invoice.issued_on}
        dueOn={invoice.due_on}
        steps={steps}
        until={isOpen ? todayIso() : steps[steps.length - 1].date}
        isToday={isOpen}
      />
    </Panel>
  )
}

interface PaymentLine extends Payment {
  left?: string
}

const voidedNote = (payment: Payment) =>
  t(invoiceCard.voided, { reason: payment.void_reason, author: payment.voided_by ?? '' })

const paymentColumns = (): Column<PaymentLine>[] => [
  {
    id: 'payment',
    header: t(invoiceCard.dateAndMethod),
    size: 13,
    isText: true,
    cell: (payment) => (
      <>
        <span className={cx('block', payment.voided_at && 'text-muted')}>
          {formatDate(payment.paid_on)} · {methodLabel(payment.method)}
        </span>
        <span className="text-muted block text-xs">
          {payment.created_by}
          {payment.note ? ` · ${payment.note}` : ''}
        </span>
        {payment.voided_at ? (
          <span className="text-danger-tone block text-xs">{voidedNote(payment)}</span>
        ) : null}
      </>
    ),
  },
  {
    id: 'date',
    header: t(common.date),
    size: 7.5,
    step: 2,
    replaces: 'payment',
    cell: (payment) => (
      <span className={cx('whitespace-nowrap', payment.voided_at && 'text-muted')}>
        {formatDate(payment.paid_on)}
      </span>
    ),
  },
  {
    id: 'method',
    header: t(common.method),
    size: 7.5,
    step: 2,
    cell: (payment) => <span className="text-neutral-tone">{methodLabel(payment.method)}</span>,
  },
  {
    id: 'note',
    header: t(common.comment),
    size: 11,
    isText: true,
    step: 2,
    cell: (payment) =>
      payment.voided_at ? (
        <span className="text-danger-tone text-xs">{voidedNote(payment)}</span>
      ) : (
        <span className="text-neutral-tone">{payment.note || '—'}</span>
      ),
  },
  {
    id: 'author',
    header: t(invoiceCard.recordedBy),
    size: 9.5,
    isText: true,
    step: 2,
    cell: (payment) => <span className="text-muted block truncate">{payment.created_by}</span>,
  },
  {
    id: 'amount',
    header: t(common.amount),
    size: 8.5,
    align: 'right',
    cell: (payment) => (
      <MoneyCell
        value={payment.amount}
        className={payment.voided_at ? 'text-muted line-through' : 'font-semibold'}
      />
    ),
  },
  {
    id: 'left',
    header: t(invoiceCard.balanceAfter),
    size: 9,
    step: 1,
    align: 'right',
    cell: ({ left }) =>
      left === undefined ? (
        <span className="text-muted">—</span>
      ) : toMinor(left) === 0n ? (
        <span className="text-success-tone">{t(invoiceCard.closed)}</span>
      ) : (
        <MoneyCell value={left} className="text-neutral-tone" />
      ),
  },
]

function PaymentsTable({ invoice }: { invoice: InvoiceDetail }) {
  const { voidPayment } = useActions()
  const { ref, columns, colgroup } = useColumns(paymentColumns(), () => 3.5)
  const left = balancesAfter(invoice)
  return (
    <table
      ref={ref}
      aria-label={t(common.payments)}
      className="w-full table-fixed border-separate border-spacing-0 text-sm"
    >
      {colgroup}
      <HeaderRow columns={columns} />
      <tbody>
        {invoice.payments.map((payment) => (
          <tr key={payment.id} className="[&:not(:last-child)>td]:border-b [&>td]:border-separator">
            {columns.map(({ id, align, cell }) => (
              <td key={id} className={cx('cell h-12', align === 'right' && 'text-right')}>
                {cell({ ...payment, left: left.get(payment.id) })}
              </td>
            ))}
            <td className="cell">
              {payment.voided_at || invoice.status === 'refunded' ? null : (
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  className="text-muted hover:text-danger-tone ml-auto flex"
                  aria-label={t(invoiceCard.voidPayment, { amount: formatMoney(payment.amount) })}
                  onPress={() => voidPayment(payment)}
                >
                  <Ban />
                </Button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Payments({ invoice }: { invoice: InvoiceDetail }) {
  const active = activePayments(invoice)
  return (
    <Panel>
      <PanelHeader
        title={t(common.payments)}
        note={active.length ? count(active.length, units.payment) : undefined}
      />
      {invoice.payments.length ? <PaymentsTable invoice={invoice} /> : <NoPayments />}
    </Panel>
  )
}

function OtherInvoices({ invoice }: { invoice: InvoiceDetail }) {
  const rows = useOtherInvoices(invoice)
  if (!rows.length) return null
  return (
    <Panel>
      <PanelHeader title={t(invoiceCard.otherUnpaidOfClient)} note={rows.length} />
      <InvoiceTable invoices={rows.slice(0, 5)} heading="title" />
    </Panel>
  )
}

/** The full page. Phones get the summary with tabs, wide screens see everything at once. */
export function InvoiceView({ id }: { id: number }) {
  const isWide = useIsWide()
  const isPanoramic = useIsPanoramic()
  const query = useInvoice(id)
  const invoice = query.data

  if (query.error instanceof ApiError && query.error.status === 404) return <NotFoundNote />
  if (query.isError && !invoice) {
    return <LoadError error={query.error} retry={() => query.refetch()} />
  }
  if (!invoice) {
    return (
      <Panel>
        <CardSkeleton />
      </Panel>
    )
  }
  if (!isWide) {
    return (
      <div className="grid grid-cols-1 gap-3">
        <Panel className="p-4 pt-2">
          <InvoiceHead invoice={invoice} Heading="h1" />
          {isOpenInvoice(invoice) ? (
            <ActionRow className="mt-3">
              <InvoiceActions invoice={invoice} />
            </ActionRow>
          ) : null}
        </Panel>
        <CardTabs label={t(invoiceCard.details)} tabs={invoiceTabs(invoice)} />
      </div>
    )
  }
  const client = (
    <Panel>
      <PanelHeader title={t(common.client)} />
      <ClientFacts invoice={invoice} />
    </Panel>
  )
  const history = (
    <Panel className="@4xl:flex-1">
      <PanelHeader title={t(common.history)} />
      <History events={invoice.events} />
    </Panel>
  )
  const others = <OtherInvoices invoice={invoice} />
  const hasPayoff = activePayments(invoice).length > 0
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4">
        <Summary invoice={invoice} />
        <div
          className={cx(
            'grid grid-cols-1 gap-4',
            isPanoramic
              ? 'grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]'
              : '@4xl:grid-cols-[minmax(0,1fr)_20rem] @[90rem]:grid-cols-[minmax(0,1fr)_26rem]',
          )}
        >
          <div className="flex min-w-0 flex-col gap-4">
            <Payoff invoice={invoice} />
            <Payments invoice={invoice} />
            {isPanoramic && hasPayoff ? null : others}
          </div>
          <div className="grid min-w-0 grid-cols-1 content-start gap-4 @xl:@max-4xl:grid-cols-2 @4xl:flex @4xl:flex-col">
            {client}
            {isPanoramic && hasPayoff ? others : null}
            {history}
          </div>
        </div>
      </div>
    </div>
  )
}
