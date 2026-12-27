import { Button } from '@heroui/react'
import { Phone, Plus } from 'lucide-react'
import { useState } from 'react'
import { useAnalytics, useInvoices, useSession } from '@/api/queries'
import type { Client } from '@/api/types'
import { cx, LiveMoney, LoadError, Money, RowsSkeleton } from '@/components/bits'
import type { CardTab } from '@/components/CardTabs'
import { AgingBar, AgingRows, MonthsChart, MonthsLegend } from '@/components/charts'
import { MoreMenu } from '@/components/Menu'
import { MoreButton } from '@/components/MoreButton'
import type { QuickControls } from '@/components/QuickFrame'
import { count, t } from '@/i18n'
import { clients as texts } from '@/i18n/messages/clients'
import { common, units } from '@/i18n/messages/common'
import { formatDate, toIso } from '@/lib/dates'
import { percent, toMinor } from '@/lib/money'
import { useActions } from './actions'
import { InvoiceListItem } from './InvoiceTable'
import { Contacts, type HeadingType, Line } from './invoiceParts'
import { telHref, useClientMenu } from './menus'
import { PaymentList } from './PaymentList'

/** Who it is and how much they owe, in one block. */
export function ClientHead({
  client,
  Heading,
  leading,
  trailing,
}: { client: Client; Heading: HeadingType } & Partial<QuickControls>) {
  const menu = useClientMenu({ inCard: true })(client)
  const hasOverdue = toMinor(client.overdue) > 0n
  return (
    <>
      <div className="flex min-h-9 items-center gap-2">
        {leading}
        <span className="text-muted min-w-0 truncate text-sm">
          {client.contact_person || t(common.client)}
        </span>
        <div className="-mr-2 ml-auto flex shrink-0 items-center">
          <MoreMenu {...menu} />
          {trailing}
        </div>
      </div>
      <Heading className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight">
        {client.name}
      </Heading>
      <dl className="bg-surface-secondary mt-3 grid grid-cols-2 gap-3 rounded-xl px-3.5 py-3">
        <div className="min-w-0">
          <dt className="text-muted text-[0.8125rem]">{t(common.debt)}</dt>
          <dd className="text-xl leading-tight font-semibold tracking-tight">
            <LiveMoney value={client.outstanding} />
          </dd>
          <dd className="text-muted mt-0.5 text-xs">
            {count(client.open_invoices_count, units.openInvoice)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted text-[0.8125rem]">{t(common.overdue)}</dt>
          <dd
            className={cx(
              'text-xl leading-tight font-semibold tracking-tight',
              hasOverdue ? 'text-danger-tone' : 'text-muted',
            )}
          >
            <LiveMoney value={client.overdue} />
          </dd>
          <dd className="text-muted mt-0.5 text-xs">
            {hasOverdue
              ? t(common.shareOfDebt, {
                  share: Math.round(percent(client.overdue, client.outstanding)),
                })
              : t(texts.nothingOverdue)}
          </dd>
        </div>
      </dl>
    </>
  )
}

export function ClientActions({ client }: { client: Client }) {
  const { createInvoice } = useActions()
  return (
    <>
      <Button onPress={() => createInvoice(client)}>
        <Plus />
        {t(common.newInvoice)}
      </Button>
      {client.phone ? (
        <Button
          variant="outline"
          aria-label={t(texts.callPhone, { phone: client.phone })}
          onPress={() => window.location.assign(telHref(client.phone))}
        >
          <Phone />
          {t(texts.call)}
        </Button>
      ) : null}
    </>
  )
}

/** What is still to be paid first; closed invoices come on request. */
function InvoicesTab({ client }: { client: Client }) {
  const [showsAll, setShowsAll] = useState(false)
  const open = client.open_invoices_count
  const onlyOpen = open > 0 && !showsAll
  const query = useInvoices({ client: client.id, state: onlyOpen ? 'open' : '' })
  const rows = query.data?.pages.flatMap((page) => page.results) ?? []
  const closed = client.invoices_count - open

  if (!client.invoices_count) {
    return <p className="text-muted px-4 pt-1 pb-4 text-sm md:px-5">{t(common.noInvoicesYet)}</p>
  }
  if (query.isPending) return <RowsSkeleton rows={3} />
  if (query.isError && !query.data) {
    return <LoadError error={query.error} retry={() => query.refetch()} />
  }
  return (
    <div className={cx('transition-opacity', query.isPlaceholderData && 'opacity-60')}>
      <ul className="divide-separator divide-y">
        {rows.map((invoice) => (
          <InvoiceListItem key={invoice.id} invoice={invoice} heading="title" />
        ))}
      </ul>
      {onlyOpen && closed > 0 ? (
        <button
          type="button"
          onClick={() => setShowsAll(true)}
          className="text-accent border-separator hover:bg-surface-secondary h-11 w-full cursor-pointer border-t text-sm font-medium transition-colors"
        >
          {t(texts.showClosed, { closed })}
        </button>
      ) : null}
      <MoreButton query={query} />
    </div>
  )
}

function PaymentsTab({ client, hasChart }: { client: Client; hasChart?: boolean }) {
  const year = useAnalytics({ months: 12, client: client.id }).data
  if (!year) return <RowsSkeleton rows={3} />
  return (
    <>
      {hasChart && year.recent_payments.length ? (
        <div className="px-4 pb-3">
          <MonthsChart months={year.months.slice(-6)} className="h-36 pt-2" />
          <div className="mt-2 flex justify-center">
            <MonthsLegend />
          </div>
        </div>
      ) : null}
      <PaymentList payments={year.recent_payments} />
    </>
  )
}

function FactsTab({ client }: { client: Client }) {
  const isOwner = useSession().data?.user?.role === 'owner'
  const year = useAnalytics({ months: 12, client: client.id }).data
  return (
    <div className="grid gap-3 px-4 pt-1 pb-4 text-sm md:px-5">
      {year && toMinor(client.outstanding) > 0n ? (
        <div className="border-separator border-b pb-2">
          <p className="text-muted mb-2 text-[0.8125rem]">{t(common.debtByAge)}</p>
          <AgingBar aging={year.aging} />
          <AgingRows
            aging={year.aging.filter((row) => row.invoices)}
            outstanding={client.outstanding}
          />
        </div>
      ) : null}
      <Contacts person={client.contact_person} phone={client.phone} email={client.email} />
      {client.note ? <p className="text-neutral-tone whitespace-pre-line">{client.note}</p> : null}
      <dl className="grid gap-1.5">
        {isOwner ? <Line label={t(common.manager)}>{client.manager.name}</Line> : null}
        <Line label={t(common.clientSince)}>{formatDate(toIso(new Date(client.created_at)))}</Line>
        {year ? (
          <>
            <Line label={t(common.issuedInYear)}>
              <Money value={year.issued.amount} />
            </Line>
            <Line label={t(common.receivedInYear)}>
              <Money value={year.received.amount} />
            </Line>
          </>
        ) : null}
      </dl>
    </div>
  )
}

export const clientTabs = (client: Client, { hasChart = false } = {}): CardTab[] => [
  {
    id: 'invoices',
    label: t(common.invoices),
    count: client.invoices_count,
    content: <InvoicesTab client={client} />,
  },
  {
    id: 'payments',
    label: t(common.payments),
    content: <PaymentsTab client={client} hasChart={hasChart} />,
  },
  { id: 'facts', label: t(common.details), content: <FactsTab client={client} /> },
]
