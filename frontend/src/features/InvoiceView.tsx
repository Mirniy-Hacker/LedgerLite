import { Button } from '@heroui/react'
import { Ban } from 'lucide-react'
import type { ReactNode } from 'react'
import { ApiError } from '@/api/http'
import { useInvoice } from '@/api/queries'
import type { InvoiceDetail, Payment } from '@/api/types'
import {
  cx,
  LoadError,
  Money,
  MoneyCell,
  NotFoundNote,
  Panel,
  PanelHeader,
  RowsSkeleton,
  StatusChip,
} from '@/components/bits'
import { CardTabs } from '@/components/CardTabs'
import { MoreMenu } from '@/components/Menu'
import { dueHint, formatDate, plural } from '@/lib/dates'
import { useIsWide } from '@/lib/hooks'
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
    <Panel>
      <div className="px-4 pt-4 pb-4 md:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <StatusChip status={invoice.status} />
              <span className="text-muted text-sm">Счёт № {invoice.number}</span>
            </div>
            <h1 className="mt-2 text-lg leading-snug font-semibold tracking-tight md:text-xl">
              {invoice.title}
            </h1>
          </div>
          <MoreMenu {...menu} className="-mr-1" />
        </div>
        {isOpen ? (
          <div className="mt-4 flex flex-wrap gap-2 *:max-sm:flex-1">
            <InvoiceActions invoice={invoice} />
          </div>
        ) : null}
      </div>
      <PaidBar invoice={invoice} className="h-1" />
      <dl className="bg-separator grid grid-cols-2 gap-px @xl:grid-cols-4">
        <Fact label={isOpen ? 'Осталось' : isRefunded ? 'Возврат оформлен на' : 'Остаток'}>
          {isOpen || isRefunded ? (
            <Money value={isOpen ? invoice.balance : invoice.paid_amount} />
          ) : (
            <span className="text-success-tone">Оплачено полностью</span>
          )}
        </Fact>
        <Fact label="Оплачено" note={`${Math.floor(share)}% суммы`}>
          <Money value={invoice.paid_amount} />
        </Fact>
        <Fact label="Сумма счёта" note={`выставлен ${formatDate(invoice.issued_on)}`}>
          <Money value={invoice.amount} />
        </Fact>
        <Fact
          label="Оплатить до"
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
    </Panel>
  )
}

function Fact({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-surface min-w-0 px-4 py-3 md:first:pl-5 @4xl:px-5">
      <dt className="text-muted text-[0.8125rem]">{label}</dt>
      <dd className="mt-0.5 leading-tight font-semibold tabular-nums">{children}</dd>
      {note ? <dd className="text-muted mt-1 text-xs">{note}</dd> : null}
    </div>
  )
}

function PaymentRow({
  payment,
  left,
  canVoid,
}: {
  payment: Payment
  left?: string
  canVoid: boolean
}) {
  const { voidPayment } = useActions()
  const isVoided = !!payment.voided_at
  return (
    <tr className="[&:not(:last-child)>td]:border-b [&>td]:border-separator">
      <td className="cell">
        <span className={cx('block', isVoided && 'text-muted')}>
          {formatDate(payment.paid_on)} · {methodLabel(payment.method)}
        </span>
        <span className="text-muted block text-xs">
          {payment.created_by}
          {payment.note ? ` · ${payment.note}` : ''}
        </span>
        {isVoided ? (
          <span className="text-danger-tone block text-xs">
            Аннулирована: {payment.void_reason} ({payment.voided_by})
          </span>
        ) : null}
      </td>
      <td className="cell text-right">
        <MoneyCell
          value={payment.amount}
          className={isVoided ? 'text-muted line-through' : 'font-semibold'}
        />
      </td>
      <td className="cell hidden text-right @lg:table-cell">
        {left === undefined ? (
          <span className="text-muted">—</span>
        ) : toMinor(left) === 0n ? (
          <span className="text-success-tone">закрыт</span>
        ) : (
          <MoneyCell value={left} className="text-neutral-tone" />
        )}
      </td>
      <td className="cell">
        {isVoided || !canVoid ? null : (
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            className="text-muted hover:text-danger-tone ml-auto flex"
            aria-label={`Аннулировать оплату ${formatMoney(payment.amount)}`}
            onPress={() => voidPayment(payment)}
          >
            <Ban />
          </Button>
        )}
      </td>
    </tr>
  )
}

function Payments({ invoice }: { invoice: InvoiceDetail }) {
  const active = activePayments(invoice)
  const left = balancesAfter(invoice)
  return (
    <Panel>
      <PanelHeader
        title="Оплаты"
        note={
          active.length ? plural(active.length, 'платёж', 'платежа', 'платежей') : undefined
        }
      />
      {invoice.payments.length ? (
        <table
          aria-label="Оплаты"
          className="w-full table-fixed border-separate border-spacing-0 text-sm"
        >
          <thead className="text-muted text-xs">
            <tr className="[&>th]:border-separator [&>th]:border-b">
              <th scope="col" className="cell py-1.5! text-left font-medium">
                Дата и способ
              </th>
              <th scope="col" className="cell w-32 py-1.5! text-right font-medium">
                Сумма
              </th>
              <th scope="col" className="cell hidden w-36 py-1.5! text-right font-medium @lg:table-cell">
                Остаток после
              </th>
              <th scope="col" className="cell w-14">
                <span className="sr-only">Действия</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {invoice.payments.map((payment) => (
              <PaymentRow
                key={payment.id}
                payment={payment}
                left={left.get(payment.id)}
                canVoid={invoice.status !== 'refunded'}
              />
            ))}
          </tbody>
        </table>
      ) : (
        <NoPayments />
      )}
    </Panel>
  )
}

function OtherInvoices({ invoice }: { invoice: InvoiceDetail }) {
  const rows = useOtherInvoices(invoice)
  if (!rows.length) return null
  return (
    <Panel>
      <PanelHeader title="Другие неоплаченные счета клиента" note={rows.length} />
      <InvoiceTable invoices={rows.slice(0, 5)} heading="title" />
    </Panel>
  )
}

/** The full page. Phones get the summary with tabs, wide screens see everything at once. */
export function InvoiceView({ id }: { id: number }) {
  const isWide = useIsWide()
  const query = useInvoice(id)
  const invoice = query.data

  if (query.error instanceof ApiError && query.error.status === 404) return <NotFoundNote />
  if (query.isError && !invoice) {
    return <LoadError error={query.error} retry={() => query.refetch()} />
  }
  if (!invoice) {
    return (
      <Panel>
        <RowsSkeleton />
      </Panel>
    )
  }
  if (!isWide) {
    return (
      <div className="grid grid-cols-1 gap-3">
        <Panel className="p-4 pt-2">
          <InvoiceHead invoice={invoice} Heading="h1" />
          {isOpenInvoice(invoice) ? (
            <div className="mt-3 flex gap-2 *:flex-1">
              <InvoiceActions invoice={invoice} />
            </div>
          ) : null}
        </Panel>
        <CardTabs label="Подробности счёта" tabs={invoiceTabs(invoice)} />
      </div>
    )
  }
  return (
    <div className="@container">
      <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <Summary invoice={invoice} />
          <Payments invoice={invoice} />
          <OtherInvoices invoice={invoice} />
        </div>
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 @xl:@max-4xl:grid-cols-2">
          <Panel>
            <PanelHeader title="Клиент" />
            <ClientFacts invoice={invoice} />
          </Panel>
          <Panel>
            <PanelHeader title="История" />
            <History events={invoice.events} />
          </Panel>
        </div>
      </div>
    </div>
  )
}
