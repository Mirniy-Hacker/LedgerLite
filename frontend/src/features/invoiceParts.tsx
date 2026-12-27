import { Button, Spinner } from '@heroui/react'
import { Ban, HandCoins, Mail, Phone, Send, UserRound } from 'lucide-react'
import { motion } from 'motion/react'
import type { ComponentType, ReactNode } from 'react'
import { useClient, useInvoices, useSession } from '@/api/queries'
import type { InvoiceDetail, InvoiceEvent } from '@/api/types'
import { cx, LiveMoney, Money, PeekLink, StatusChip } from '@/components/bits'
import type { CardTab } from '@/components/CardTabs'
import { MoreMenu } from '@/components/Menu'
import type { QuickControls } from '@/components/QuickFrame'
import { count, rich, t } from '@/i18n'
import { common, units } from '@/i18n/messages/common'
import { invoiceCard } from '@/i18n/messages/invoice'
import { dueHint, formatDate, formatMoment } from '@/lib/dates'
import { EVENTS, methodLabel, STATUS } from '@/lib/labels'
import { formatMoney, fromMinor, percent, toMinor } from '@/lib/money'
import { useActions } from './actions'
import { InvoiceListItem } from './InvoiceTable'
import { isOpenInvoice, telHref, useInvoiceMenu } from './menus'

/** The panel names itself through its heading, the page through its h1. */
export type HeadingType = ComponentType<{ className?: string; children: ReactNode }> | 'h1'

export function Contact({ icon: Icon, children }: { icon: typeof Phone; children: ReactNode }) {
  return (
    <li className="flex min-h-7 items-center gap-2 pointer-coarse:min-h-11">
      <Icon className="text-muted size-4 shrink-0" aria-hidden />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

/** Person, phone and e-mail, each ready to use. */
export function Contacts({
  person,
  phone,
  email,
  className,
}: {
  person?: string
  phone?: string
  email?: string
  className?: string
}) {
  const link = 'text-accent underline-offset-4 hover:underline'
  return (
    <ul className={className}>
      {person ? <Contact icon={UserRound}>{person}</Contact> : null}
      {phone ? (
        <Contact icon={Phone}>
          <a className={link} href={telHref(phone)}>
            {phone}
          </a>
        </Contact>
      ) : null}
      {email ? (
        <Contact icon={Mail}>
          <a className={link} href={`mailto:${email}`}>
            {email}
          </a>
        </Contact>
      ) : null}
    </ul>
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

export function PaidBar({ invoice, className }: { invoice: InvoiceDetail; className?: string }) {
  const share = percent(invoice.paid_amount, invoice.amount)
  return (
    <div
      role="progressbar"
      aria-label={t(common.paid)}
      aria-valuenow={Math.round(share)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cx('bg-surface-tertiary overflow-hidden', className)}
    >
      <motion.div
        className={cx('h-full', invoice.status === 'refunded' ? 'bg-refund-tone' : 'bg-accent')}
        initial={{ width: 0 }}
        animate={{ width: `${share}%` }}
        transition={{ duration: 0.25 }}
      />
    </div>
  )
}

export const activePayments = (invoice: InvoiceDetail) =>
  invoice.payments.filter((payment) => !payment.voided_at)

/** The state of an invoice in one block: what is left, until when, how much has come. */
export function InvoiceHead({
  invoice,
  Heading,
  leading,
  trailing,
}: { invoice: InvoiceDetail; Heading: HeadingType } & Partial<QuickControls>) {
  const menu = useInvoiceMenu({ inCard: true })(invoice)
  const isOpen = isOpenInvoice(invoice)
  const isRefunded = invoice.status === 'refunded'
  const payments = activePayments(invoice).length
  const phone = invoice.client.phone
  return (
    <>
      <div className="flex min-h-9 items-center gap-2">
        {leading}
        <StatusChip status={invoice.status} />
        <div className="-mr-2 ml-auto flex shrink-0 items-center">
          <MoreMenu {...menu} />
          {trailing}
        </div>
      </div>
      <Heading className="mt-1 line-clamp-2 text-lg leading-snug font-semibold tracking-tight">
        {invoice.title}
      </Heading>
      <p className="mt-0.5 flex items-center gap-1.5 text-sm">
        <span className="text-muted shrink-0">
          {t(common.invoiceNumber, { number: invoice.number })}
        </span>
        <span className="text-muted" aria-hidden>
          ·
        </span>
        <PeekLink
          kind="client"
          id={invoice.client.id}
          className="text-accent min-w-0 truncate font-medium underline-offset-4 hover:underline"
        >
          {invoice.client.name}
        </PeekLink>
        {phone ? (
          <a
            href={telHref(phone)}
            aria-label={t(common.callClient, { client: invoice.client.name, phone })}
            title={phone}
            className="text-accent hover:bg-accent-soft -my-2 grid size-8 shrink-0 place-items-center rounded-lg transition-colors pointer-coarse:size-11"
          >
            <Phone className="size-4" aria-hidden />
          </a>
        ) : null}
      </p>
      <div className="bg-surface-secondary mt-3 rounded-xl px-3.5 py-3">
        <div className="flex items-end justify-between gap-3">
          <div className="shrink-0">
            <p className="text-muted text-[0.8125rem]">
              {isOpen
                ? t(invoiceCard.left)
                : isRefunded
                  ? t(invoiceCard.refundedOn)
                  : t(common.balance)}
            </p>
            {isOpen || isRefunded ? (
              <LiveMoney
                value={isOpen ? invoice.balance : invoice.paid_amount}
                className="block! text-2xl leading-tight font-semibold tracking-tight"
              />
            ) : (
              <p className="text-success-tone text-lg leading-snug font-semibold">
                {t(invoiceCard.paidInFull)}
              </p>
            )}
          </div>
          <div className="min-w-0 text-right text-[0.8125rem]">
            <p className="text-muted">{t(invoiceCard.due, { date: formatDate(invoice.due_on) })}</p>
            {isOpen ? (
              <p
                className={cx(
                  'font-medium',
                  invoice.days_overdue > 0 ? 'text-danger-tone' : 'text-neutral-tone',
                )}
              >
                {dueHint(invoice.due_on, invoice.days_overdue)}
              </p>
            ) : null}
          </div>
        </div>
        <PaidBar invoice={invoice} className="mt-2.5 h-1.5 rounded-full" />
        <p className="text-muted mt-1.5 flex justify-between gap-3 text-xs">
          <span>
            {rich(invoiceCard.paidOf, {
              paid: <Money value={invoice.paid_amount} />,
              amount: <Money value={invoice.amount} />,
            })}
          </span>
          {payments ? <span className="shrink-0">{count(payments, units.payment)}</span> : null}
        </p>
      </div>
    </>
  )
}

export function InvoiceActions({ invoice }: { invoice: InvoiceDetail }) {
  const { pay, markSent, changing } = useActions()
  const isChanging = changing === invoice.id
  return (
    <>
      <Button onPress={() => pay(invoice)}>
        <HandCoins />
        {t(common.recordPayment)}
      </Button>
      {invoice.status === 'issued' ? (
        <Button variant="outline" isPending={isChanging} onPress={() => markSent(invoice)}>
          {isChanging ? <Spinner size="sm" color="current" /> : <Send />}
          {t(invoiceCard.markSent)}
        </Button>
      ) : null}
    </>
  )
}

/** What was still owed right after each payment, in the order the money came. */
export function balancesAfter(invoice: InvoiceDetail) {
  const left = new Map<number, string>()
  let rest = toMinor(invoice.amount)
  activePayments(invoice)
    .sort((a, b) => a.paid_on.localeCompare(b.paid_on) || a.id - b.id)
    .forEach((payment) => {
      rest -= toMinor(payment.amount)
      left.set(payment.id, fromMinor(rest < 0n ? 0n : rest))
    })
  return left
}

export function NoPayments() {
  return <p className="text-muted px-4 pt-1 pb-4 text-sm md:px-5">{t(invoiceCard.noPayments)}</p>
}

function PaymentItems({ invoice }: { invoice: InvoiceDetail }) {
  const { voidPayment } = useActions()
  const left = balancesAfter(invoice)
  if (!invoice.payments.length) return <NoPayments />
  return (
    <ul className="divide-separator divide-y pb-1">
      {invoice.payments.map((payment) => {
        const isVoided = !!payment.voided_at
        const rest = left.get(payment.id)
        return (
          <li
            key={payment.id}
            className="flex min-h-14 items-center gap-2 py-2 pr-2 pl-4 text-sm md:pl-5"
          >
            <div className="min-w-0 flex-1">
              <p className={cx(isVoided && 'text-muted')}>
                {formatDate(payment.paid_on)} · {methodLabel(payment.method)}
              </p>
              <p className="text-muted text-xs">
                {payment.created_by}
                {payment.note ? ` · ${payment.note}` : ''}
              </p>
              {isVoided ? (
                <p className="text-danger-tone text-xs">
                  {t(invoiceCard.voided, {
                    reason: payment.void_reason,
                    author: payment.voided_by ?? '',
                  })}
                </p>
              ) : null}
            </div>
            <div className="shrink-0 text-right">
              <Money
                value={payment.amount}
                className={isVoided ? 'text-muted line-through' : 'font-semibold'}
              />
              {rest === undefined ? null : (
                <p className="text-muted text-xs">
                  {toMinor(rest) === 0n ? (
                    <span className="text-success-tone">{t(invoiceCard.invoiceClosed)}</span>
                  ) : (
                    rich(invoiceCard.restOf, { balance: <Money value={rest} /> })
                  )}
                </p>
              )}
            </div>
            {isVoided || invoice.status === 'refunded' ? (
              <span className="w-9 pointer-coarse:w-11" />
            ) : (
              <Button
                isIconOnly
                variant="ghost"
                className="text-muted hover:text-danger-tone"
                aria-label={t(invoiceCard.voidPayment, { amount: formatMoney(payment.amount) })}
                onPress={() => voidPayment(payment)}
              >
                <Ban />
              </Button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Contacts and the client's whole debt. */
export function ClientFacts({ invoice }: { invoice: InvoiceDetail }) {
  const isOwner = useSession().data?.user?.role === 'owner'
  const client = useClient(invoice.client.id).data
  return (
    <div className="@container px-4 pb-4 text-sm md:px-5">
      <div className="@xl:grid @xl:grid-cols-2 @xl:gap-8">
        <div>
          <PeekLink
            kind="client"
            id={invoice.client.id}
            className="hover:text-accent font-medium transition-colors"
          >
            {invoice.client.name}
          </PeekLink>
          <Contacts
            className="mt-1"
            person={invoice.client.contact_person}
            phone={invoice.client.phone}
            email={client?.email}
          />
        </div>
        <dl className="border-separator content-start grid gap-1.5 @max-xl:mt-3 @max-xl:border-t @max-xl:pt-3 @xl:border-l @xl:pl-8">
          <Line label={t(invoiceCard.clientDebt)}>
            {client ? <Money value={client.outstanding} /> : '…'}
          </Line>
          {client && toMinor(client.overdue) > 0n ? (
            <Line label={t(invoiceCard.ofItOverdue)}>
              <Money value={client.overdue} className="text-danger-tone" />
            </Line>
          ) : null}
          {isOwner ? <Line label={t(common.manager)}>{invoice.manager.name}</Line> : null}
        </dl>
      </div>
    </div>
  )
}

/** The rest of what this client owes, so one call can settle everything. */
export function useOtherInvoices(invoice: InvoiceDetail) {
  const open = useInvoices({
    client: invoice.client.id,
    state: 'open',
    ordering: 'due_on',
  })
  return (open.data?.pages[0].results ?? []).filter((row) => row.id !== invoice.id)
}

function ClientTab({ invoice }: { invoice: InvoiceDetail }) {
  const others = useOtherInvoices(invoice)
  return (
    <>
      <ClientFacts invoice={invoice} />
      {others.length ? (
        <section className="border-separator border-t">
          <h3 className="px-4 pt-3 text-sm font-semibold md:px-5">{t(invoiceCard.otherUnpaid)}</h3>
          <ul className="divide-separator divide-y">
            {others.slice(0, 5).map((row) => (
              <InvoiceListItem key={row.id} invoice={row} heading="title" />
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}

function eventDetails(event: InvoiceEvent) {
  const parts = []
  if (event.amount) parts.push(formatMoney(event.amount))
  if (event.from_status && event.from_status !== event.to_status) {
    parts.push(`${t(STATUS[event.from_status].label)} → ${t(STATUS[event.to_status].label)}`)
  }
  return parts.join(' · ')
}

export function History({ events }: { events: InvoiceEvent[] }) {
  return (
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
              <span className="font-medium">{t(EVENTS[event.kind])}</span>
              <span className="text-muted text-xs">{formatMoment(event.created_at)}</span>
            </p>
            {details ? <p>{details}</p> : null}
            {event.comment ? <p className="text-neutral-tone">{event.comment}</p> : null}
            <p className="text-muted text-xs">{event.actor}</p>
          </li>
        )
      })}
    </ol>
  )
}

export const invoiceTabs = (invoice: InvoiceDetail): CardTab[] => [
  {
    id: 'payments',
    label: t(common.payments),
    content: <PaymentItems invoice={invoice} />,
  },
  { id: 'client', label: t(common.client), content: <ClientTab invoice={invoice} /> },
  {
    id: 'history',
    label: t(common.history),
    content: <History events={invoice.events} />,
  },
]
