import { Button } from '@heroui/react'
import { Mail, Phone, Plus, UserRound } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '@/api/http'
import { useAnalytics, useClient, useInvoices, useSession } from '@/api/queries'
import type { Client, RecentPayment } from '@/api/types'
import {
  cx,
  Figures,
  LoadError,
  Money,
  NotFoundNote,
  Panel,
  PanelHeader,
  PeekLink,
  RowsSkeleton,
} from '@/components/bits'
import { AgingBar, AgingRows, MonthsChart, MonthsLegend } from '@/components/charts'
import { MoreMenu } from '@/components/Menu'
import { MoreButton } from '@/components/MoreButton'
import { formatDate, plural, toIso } from '@/lib/dates'
import { methodLabel } from '@/lib/labels'
import { percent, toMinor } from '@/lib/money'
import { useActions } from './actions'
import { InvoiceTable } from './InvoiceTable'
import { Contact, type HeadingType, Line } from './InvoiceView'
import { telHref, useClientMenu } from './menus'

function Summary({ client, Heading }: { client: Client; Heading: HeadingType }) {
  const { createInvoice } = useActions()
  const menu = useClientMenu({ inCard: true })(client)
  const year = useAnalytics({ months: 12, client: client.id }).data
  const link = 'text-accent font-medium underline-offset-4 hover:underline'
  return (
    <Panel>
      <div className="px-4 py-4 md:px-5">
        <div className="flex items-start justify-between gap-3">
          <Heading className="min-w-0 text-lg leading-snug font-semibold tracking-tight md:text-xl">
            {client.name}
          </Heading>
          <div className="flex shrink-0 items-center gap-1">
            <Button className="max-sm:hidden" onPress={() => createInvoice(client)}>
              <Plus />
              Новый счёт
            </Button>
            <MoreMenu {...menu} className="-mr-1" />
          </div>
        </div>
        <ul className="mt-1.5 flex flex-wrap gap-x-5 text-sm">
          {client.contact_person ? (
            <Contact icon={UserRound}>{client.contact_person}</Contact>
          ) : null}
          {client.phone ? (
            <Contact icon={Phone}>
              <a className={link} href={telHref(client.phone)}>
                {client.phone}
              </a>
            </Contact>
          ) : null}
          {client.email ? (
            <Contact icon={Mail}>
              <a className={link} href={`mailto:${client.email}`}>
                {client.email}
              </a>
            </Contact>
          ) : null}
        </ul>
        <Button className="mt-3 sm:hidden" fullWidth onPress={() => createInvoice(client)}>
          <Plus />
          Новый счёт
        </Button>
      </div>
      <Figures
        className="border-separator border-t"
        items={[
          {
            label: 'Долг',
            value: client.outstanding,
            note: plural(client.open_invoices_count, 'открытый счёт', 'открытых счёта', 'открытых счетов'),
          },
          {
            label: 'Просрочено',
            value: client.overdue,
            tone: 'danger',
            note: `${Math.round(percent(client.overdue, client.outstanding))}% долга`,
          },
          {
            label: 'Выставлено за год',
            value: year?.issued.amount ?? '0',
            note: year && plural(year.issued.count, 'счёт', 'счёта', 'счетов'),
          },
          {
            label: 'Поступило за год',
            value: year?.received.amount ?? '0',
            note: year && plural(year.received.count, 'платёж', 'платежа', 'платежей'),
          },
        ]}
      />
    </Panel>
  )
}

function Invoices({ client }: { client: Client }) {
  const [onlyOpen, setOnlyOpen] = useState(false)
  const invoices = useInvoices({ client: client.id, state: onlyOpen ? 'open' : '' })
  const rows = invoices.data?.pages.flatMap((page) => page.results) ?? []
  return (
    <Panel>
      <PanelHeader title="Счета" note={client.invoices_count || undefined}>
        {client.invoices_count ? (
          <div role="group" aria-label="Какие счета показать" className="bg-default flex rounded-lg p-0.5">
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={onlyOpen === value}
                onClick={() => setOnlyOpen(value)}
                className={cx(
                  'h-7 cursor-pointer rounded-md px-2.5 text-[0.8125rem] font-medium transition-colors pointer-coarse:h-10',
                  onlyOpen === value ? 'bg-surface shadow-surface' : 'text-muted hover:text-foreground',
                )}
              >
                {value ? 'К оплате' : 'Все'}
              </button>
            ))}
          </div>
        ) : null}
      </PanelHeader>
      <div className={cx('transition-opacity', invoices.isPlaceholderData && 'opacity-60')}>
        {invoices.isPending ? (
          <RowsSkeleton rows={3} />
        ) : invoices.isError && !invoices.data ? (
          <LoadError error={invoices.error} retry={() => invoices.refetch()} />
        ) : rows.length ? (
          <InvoiceTable invoices={rows} heading="title" />
        ) : (
          <p className="text-muted px-4 pb-4 text-sm md:px-5">
            {onlyOpen ? 'Все счета этого клиента закрыты.' : 'Счетов пока нет.'}
          </p>
        )}
      </div>
      <MoreButton query={invoices} />
    </Panel>
  )
}

export function PaymentList({
  payments,
  showClient,
}: {
  payments: RecentPayment[]
  showClient?: boolean
}) {
  return (
    <ul className="pb-2">
      {payments.map((payment) => (
        <li key={payment.id}>
          <PeekLink
            kind="invoice"
            id={payment.invoice}
            className="hover:bg-surface-secondary flex min-h-12 items-center gap-3 px-4 py-1.5 text-sm -outline-offset-2! transition-colors md:px-5"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">
                {showClient ? payment.client : `Счёт № ${payment.number}`}
              </span>
              <span className="text-muted block truncate text-xs">
                {formatDate(payment.paid_on)} · {methodLabel(payment.method)}
                {showClient ? ` · № ${payment.number}` : ''}
              </span>
            </span>
            <Money value={payment.amount} className="text-success-tone font-semibold" />
          </PeekLink>
        </li>
      ))}
    </ul>
  )
}

function Turnover({ client }: { client: Client }) {
  const year = useAnalytics({ months: 12, client: client.id }).data
  const half = year?.months.slice(-6)
  if (!half?.some((row) => toMinor(row.issued) || toMinor(row.received))) return null
  return (
    <div className="grid grid-cols-1 items-start gap-3 md:gap-4 @xl:grid-cols-2">
      <Panel className="overflow-visible">
        <PanelHeader title="Динамика за полгода" />
        <div className="px-4 pb-4 md:px-5">
          <MonthsLegend />
          <MonthsChart months={half} className="mt-4 h-40" />
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="Последние оплаты" />
        {year?.recent_payments.length ? (
          <PaymentList payments={year.recent_payments.slice(0, 4)} />
        ) : (
          <p className="text-muted px-4 pb-4 text-sm md:px-5">Оплат ещё не было.</p>
        )}
      </Panel>
    </div>
  )
}

function Aside({ client }: { client: Client }) {
  const isOwner = useSession().data?.user?.role === 'owner'
  const year = useAnalytics({ months: 12, client: client.id }).data
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-3 md:gap-4 @xl:@max-4xl:grid-cols-2">
      {year && toMinor(client.outstanding) > 0n ? (
        <Panel>
          <PanelHeader title="Долг по срокам" />
          <div className="px-4 pt-1 pb-2 md:px-5">
            <AgingBar aging={year.aging} />
            <div className="mt-2">
              <AgingRows
                aging={year.aging.filter((row) => row.invoices)}
                outstanding={client.outstanding}
              />
            </div>
          </div>
        </Panel>
      ) : null}
      <Panel>
        <PanelHeader title="Сведения" />
        <div className="px-4 pb-4 text-sm md:px-5">
          {client.note ? (
            <p className="text-neutral-tone mb-3 whitespace-pre-line">{client.note}</p>
          ) : null}
          <dl className="grid gap-1.5">
            {isOwner ? <Line label="Менеджер">{client.manager.name}</Line> : null}
            <Line label="Клиент с">{formatDate(toIso(new Date(client.created_at)))}</Line>
            <Line label="Счетов всего">{client.invoices_count}</Line>
          </dl>
        </div>
      </Panel>
    </div>
  )
}

export function ClientView({ id, Heading }: { id: number; Heading: HeadingType }) {
  const client = useClient(id)

  if (client.error instanceof ApiError && client.error.status === 404) return <NotFoundNote />
  if (client.isError && !client.data) {
    return <LoadError error={client.error} retry={() => client.refetch()} />
  }
  if (!client.data) {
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
          <Summary client={client.data} Heading={Heading} />
          <Invoices client={client.data} />
          <Turnover client={client.data} />
        </div>
        <Aside client={client.data} />
      </div>
    </div>
  )
}
