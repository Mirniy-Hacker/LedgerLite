import { Button } from '@heroui/react'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '@/api/http'
import { useAnalytics, useClient, useInvoices, useSession } from '@/api/queries'
import type { Client } from '@/api/types'
import {
  cx,
  Figures,
  LoadError,
  NotFoundNote,
  Panel,
  PanelHeader,
  RowsSkeleton,
} from '@/components/bits'
import { AgingBar, AgingRows, MonthsChart, MonthsLegend } from '@/components/charts'
import { CardTabs } from '@/components/CardTabs'
import { MoreMenu } from '@/components/Menu'
import { MoreButton } from '@/components/MoreButton'
import { formatDate, plural, toIso } from '@/lib/dates'
import { useIsWide } from '@/lib/hooks'
import { percent, toMinor } from '@/lib/money'
import { useActions } from './actions'
import { InvoiceTable } from './InvoiceTable'
import { ClientActions, ClientHead, clientTabs } from './clientParts'
import { Contacts, Line } from './invoiceParts'
import { useClientMenu } from './menus'
import { PaymentList } from './PaymentList'

function Summary({ client }: { client: Client }) {
  const { createInvoice } = useActions()
  const menu = useClientMenu({ inCard: true })(client)
  const year = useAnalytics({ months: 12, client: client.id }).data
  return (
    <Panel>
      <div className="px-4 py-4 md:px-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 text-lg leading-snug font-semibold tracking-tight md:text-xl">
            {client.name}
          </h1>
          <div className="flex shrink-0 items-center gap-1">
            <Button onPress={() => createInvoice(client)}>
              <Plus />
              Новый счёт
            </Button>
            <MoreMenu {...menu} className="-mr-1" />
          </div>
        </div>
        <Contacts
          className="mt-1.5 flex flex-wrap gap-x-5 text-sm"
          person={client.contact_person}
          phone={client.phone}
          email={client.email}
        />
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

function PhoneView({ client }: { client: Client }) {
  return (
    <div className="grid grid-cols-1 gap-3">
      <Panel className="p-4 pt-2">
        <ClientHead client={client} Heading="h1" />
        <div className="mt-3 flex gap-2 *:flex-1">
          <ClientActions client={client} />
        </div>
      </Panel>
      <CardTabs label="Подробности о клиенте" tabs={clientTabs(client, { hasChart: true })} />
    </div>
  )
}

/** The full page. Phones get the summary with tabs, wide screens see everything at once. */
export function ClientView({ id }: { id: number }) {
  const isWide = useIsWide()
  const query = useClient(id)
  const client = query.data

  if (query.error instanceof ApiError && query.error.status === 404) return <NotFoundNote />
  if (query.isError && !client) {
    return <LoadError error={query.error} retry={() => query.refetch()} />
  }
  if (!client) {
    return (
      <Panel>
        <RowsSkeleton />
      </Panel>
    )
  }
  if (!isWide) return <PhoneView client={client} />
  return (
    <div className="@container">
      <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <Summary client={client} />
          <Invoices client={client} />
          <Turnover client={client} />
        </div>
        <Aside client={client} />
      </div>
    </div>
  )
}
