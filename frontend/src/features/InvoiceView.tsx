import { Button } from '@heroui/react'
import { Ban, HandCoins, Mail, Phone, Send, UserRound } from 'lucide-react'
import { motion } from 'motion/react'
import type { ComponentType, ReactNode } from 'react'
import { ApiError } from '@/api/http'
import { useClient, useInvoice, useInvoices, useSession } from '@/api/queries'
import type { InvoiceDetail, InvoiceEvent, Payment } from '@/api/types'
import {
  cx,
  LoadError,
  Money,
  MoneyCell,
  NotFoundNote,
  Panel,
  PanelHeader,
  PeekLink,
  RowsSkeleton,
  StatusChip,
} from '@/components/bits'
import { MoreMenu } from '@/components/Menu'
import { dueHint, formatDate, formatMoment, plural } from '@/lib/dates'
import { EVENTS, methodLabel, STATUS } from '@/lib/labels'
import { formatMoney, fromMinor, percent, toMinor } from '@/lib/money'
import { useActions } from './actions'
import { InvoiceTable } from './InvoiceTable'
import { isOpenInvoice, telHref, useInvoiceMenu } from './menus'

/** The panel names itself through its heading, the page through its h1. */
export type HeadingType = ComponentType<{ className?: string; children: ReactNode }> | 'h1'

function Summary({ invoice, Heading }: { invoice: InvoiceDetail; Heading: HeadingType }) {
  const { pay, markSent } = useActions()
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
            <Heading className="mt-2 text-lg leading-snug font-semibold tracking-tight md:text-xl">
              {invoice.title}
            </Heading>
          </div>
          <MoreMenu {...menu} className="-mr-1" />
        </div>
        {isOpen ? (
          <div className="mt-4 flex flex-wrap gap-2 *:max-sm:flex-1">
            <Button onPress={() => pay(invoice)}>
              <HandCoins />
              Внести оплату
            </Button>
            {invoice.status === 'issued' ? (
              <Button variant="outline" onPress={() => markSent(invoice)}>
                <Send />
                Отправлен, ждём оплаты
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label="Оплачено"
        aria-valuenow={Math.round(share)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="bg-surface-tertiary h-1"
      >
        <motion.div
          className={cx('h-full', isRefunded ? 'bg-refund-tone' : 'bg-accent')}
          initial={{ width: 0 }}
          animate={{ width: `${share}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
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

/** What was still owed right after each payment, in the order the money came. */
function balancesAfter(invoice: InvoiceDetail) {
  const left = new Map<number, string>()
  let rest = toMinor(invoice.amount)
  invoice.payments
    .filter((payment) => !payment.voided_at)
    .sort((a, b) => a.paid_on.localeCompare(b.paid_on) || a.id - b.id)
    .forEach((payment) => {
      rest -= toMinor(payment.amount)
      left.set(payment.id, fromMinor(rest < 0n ? 0n : rest))
    })
  return left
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
  const { pay } = useActions()
  const active = invoice.payments.filter((payment) => !payment.voided_at)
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
        <p className="text-muted px-4 pb-4 text-sm md:px-5">
          Оплат ещё не было. Можно{' '}
          <button
            type="button"
            className="text-accent cursor-pointer font-medium underline-offset-4 hover:underline"
            onClick={() => pay(invoice)}
          >
            внести часть суммы
          </button>
          : остаток и статус пересчитаются сами.
        </p>
      )}
    </Panel>
  )
}

function ClientCard({ invoice }: { invoice: InvoiceDetail }) {
  const isOwner = useSession().data?.user?.role === 'owner'
  const client = useClient(invoice.client.id).data
  const link = 'hover:text-accent transition-colors'
  return (
    <Panel>
      <PanelHeader title="Клиент">
        <PeekLink
          kind="client"
          id={invoice.client.id}
          className="text-accent text-sm font-medium underline-offset-4 hover:underline"
        >
          Открыть
        </PeekLink>
      </PanelHeader>
      <div className="px-4 pb-4 text-sm md:px-5">
        <p className="font-medium">{invoice.client.name}</p>
        <ul className="text-neutral-tone mt-1">
          {invoice.client.contact_person ? (
            <Contact icon={UserRound}>{invoice.client.contact_person}</Contact>
          ) : null}
          {invoice.client.phone ? (
            <Contact icon={Phone}>
              <a className={link} href={telHref(invoice.client.phone)}>
                {invoice.client.phone}
              </a>
            </Contact>
          ) : null}
          {client?.email ? (
            <Contact icon={Mail}>
              <a className={link} href={`mailto:${client.email}`}>
                {client.email}
              </a>
            </Contact>
          ) : null}
        </ul>
        <dl className="border-separator mt-3 grid gap-1.5 border-t pt-3">
          <Line label="Весь долг клиента">
            {client ? <Money value={client.outstanding} /> : '…'}
          </Line>
          {client && toMinor(client.overdue) > 0n ? (
            <Line label="Из него просрочено">
              <Money value={client.overdue} className="text-danger-tone" />
            </Line>
          ) : null}
          {isOwner ? <Line label="Менеджер">{invoice.manager.name}</Line> : null}
        </dl>
      </div>
    </Panel>
  )
}

/** The rest of what this client owes, so one call can settle everything. */
function OtherInvoices({ invoice }: { invoice: InvoiceDetail }) {
  const open = useInvoices({ client: invoice.client.id, state: 'open', ordering: 'due_on' })
  const rows = (open.data?.pages[0].results ?? []).filter((row) => row.id !== invoice.id)
  if (!rows.length) return null
  return (
    <Panel>
      <PanelHeader title="Другие неоплаченные счета клиента" note={rows.length} />
      <InvoiceTable invoices={rows.slice(0, 5)} heading="title" />
    </Panel>
  )
}

export function Contact({ icon: Icon, children }: { icon: typeof Phone; children: ReactNode }) {
  return (
    <li className="flex min-h-7 items-center gap-2 pointer-coarse:min-h-11">
      <Icon className="text-muted size-4 shrink-0" aria-hidden />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

export function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

function eventDetails(event: InvoiceEvent) {
  const parts = []
  if (event.amount) parts.push(formatMoney(event.amount))
  if (event.from_status && event.from_status !== event.to_status) {
    parts.push(`${STATUS[event.from_status].label} → ${STATUS[event.to_status].label}`)
  }
  return parts.join(' · ')
}

function History({ events }: { events: InvoiceEvent[] }) {
  return (
    <Panel>
      <PanelHeader title="История" />
      <ol className="border-border mt-1 mb-4 ml-5.5 grid gap-3 border-l pr-4 pl-4 md:ml-6.5 md:pr-5">
        {events.map((event) => {
          const details = eventDetails(event)
          return (
            <li key={event.id} className="relative text-sm">
              <span
                aria-hidden
                className="bg-surface border-accent absolute top-1.5 -left-[1.28rem] size-2 rounded-full border-2"
              />
              <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-medium">{EVENTS[event.kind]}</span>
                <span className="text-muted text-xs">{formatMoment(event.created_at)}</span>
              </p>
              {details ? <p>{details}</p> : null}
              {event.comment ? <p className="text-neutral-tone">{event.comment}</p> : null}
              <p className="text-muted text-xs">{event.actor}</p>
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}

export function InvoiceView({ id, Heading }: { id: number; Heading: HeadingType }) {
  const invoice = useInvoice(id)

  if (invoice.error instanceof ApiError && invoice.error.status === 404) return <NotFoundNote />
  if (invoice.isError && !invoice.data) {
    return <LoadError error={invoice.error} retry={() => invoice.refetch()} />
  }
  if (!invoice.data) {
    return (
      <Panel>
        <RowsSkeleton />
      </Panel>
    )
  }
  return (
    <div className="@container">
      <div className="grid grid-cols-1 items-start gap-3 md:gap-4 @4xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid min-w-0 grid-cols-1 gap-3 md:gap-4">
          <Summary invoice={invoice.data} Heading={Heading} />
          <Payments invoice={invoice.data} />
          <OtherInvoices invoice={invoice.data} />
        </div>
        <div className="grid min-w-0 grid-cols-1 items-start gap-3 md:gap-4 @xl:@max-4xl:grid-cols-2">
          <ClientCard invoice={invoice.data} />
          <History events={invoice.data.events} />
        </div>
      </div>
    </div>
  )
}

