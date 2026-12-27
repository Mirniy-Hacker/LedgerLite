import { Button } from '@heroui/react'
import { Copy, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { ApiError } from '@/api/http'
import { useAnalytics, useClient, useInvoices, useSession } from '@/api/queries'
import type { Client, MonthTotals, RecentPayment } from '@/api/types'
import {
  ActionRow,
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
import { CardSkeleton } from '@/components/skeletons'
import { MoreButton } from '@/components/MoreButton'
import { days, formatDate, plural, toIso } from '@/lib/dates'
import { useIsPanoramic, useIsWide } from '@/lib/hooks'
import { percent, toMinor } from '@/lib/money'
import { useActions } from './actions'
import { InvoiceTable } from './InvoiceTable'
import { ClientActions, ClientHead, clientTabs } from './clientParts'
import { Contacts, Line } from './invoiceParts'
import { copyContacts, useClientMenu } from './menus'
import { PaymentList } from './PaymentList'

const useYear = (client: Client) => useAnalytics({ months: 12, client: client.id }).data

/** Who it is and how things stand; side by side as soon as the line is long enough. */
function Summary({ client }: { client: Client }) {
  const { createInvoice } = useActions()
  const menu = useClientMenu({ inCard: true })(client)
  const year = useYear(client)
  const hasContacts = !!(client.contact_person || client.phone || client.email)
  return (
    <Panel className="@container">
      <div className="@[80rem]:grid @[80rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col justify-center px-4 py-4 md:px-5">
          <div className="flex items-start justify-between gap-3">
            <h1 className="min-w-0 text-lg leading-snug font-semibold tracking-tight md:text-xl">
              {client.name}
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              {hasContacts ? (
                <Button
                  isIconOnly
                  variant="outline"
                  aria-label="Скопировать контакты"
                  onPress={() => void copyContacts(client)}
                >
                  <Copy />
                </Button>
              ) : null}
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
          className="border-separator *:content-center @max-[80rem]:border-t @[80rem]:border-l"
          items={[
            {
              label: 'Долг',
              value: client.outstanding,
              note: plural(
                client.open_invoices_count,
                'открытый счёт',
                'открытых счёта',
                'открытых счетов',
              ),
            },
            {
              label: 'Просрочено',
              value: client.overdue,
              tone: 'danger',
              note: `${Math.round(percent(client.overdue, client.outstanding))}% долга`,
            },
            {
              label: 'Выставлено за год',
              value: year?.issued.amount,
              note: year ? plural(year.issued.count, 'счёт', 'счёта', 'счетов') : '…',
            },
            {
              label: 'Поступило за год',
              value: year?.received.amount,
              note: year ? plural(year.received.count, 'платёж', 'платежа', 'платежей') : '…',
            },
          ]}
        />
      </div>
    </Panel>
  )
}

/** What is still owed, the nearest deadline first, and below it what is already closed. */
function Invoices({ client }: { client: Client }) {
  const open = useInvoices({
    client: client.id,
    state: 'open',
    ordering: 'due_on',
  })
  const closed = useInvoices({ client: client.id, state: 'closed' })
  const closedCount = client.invoices_count - client.open_invoices_count
  return (
    <>
      <Panel>
        <PanelHeader title="К оплате" note={client.open_invoices_count || undefined} />
        <InvoiceRows query={open}>
          {client.invoices_count ? 'Все счета этого клиента закрыты.' : 'Счетов пока нет.'}
        </InvoiceRows>
      </Panel>
      {closedCount ? (
        <Panel>
          <PanelHeader title="Закрытые счета" note={closedCount} />
          <InvoiceRows query={closed} isClosed />
        </Panel>
      ) : null}
    </>
  )
}

function InvoiceRows({
  query,
  isClosed,
  children,
}: {
  query: ReturnType<typeof useInvoices>
  isClosed?: boolean
  children?: ReactNode
}) {
  const rows = query.data?.pages.flatMap((page) => page.results) ?? []
  if (query.isPending) return <RowsSkeleton rows={2} />
  if (query.isError && !query.data) {
    return <LoadError error={query.error} retry={() => query.refetch()} />
  }
  if (!rows.length) return <p className="text-muted px-4 pb-4 text-sm md:px-5">{children}</p>
  return (
    <>
      <InvoiceTable invoices={rows} heading="title" isClosed={isClosed} />
      <MoreButton query={query} />
    </>
  )
}

const isActive = (months: MonthTotals[]) =>
  months.some((row) => toMinor(row.issued) || toMinor(row.received))

function Turnover({ months, title }: { months: MonthTotals[]; title: string }) {
  return (
    <Panel className="@container flex max-h-[clamp(24rem,60dvh,44rem)] min-w-0 flex-1 flex-col overflow-visible">
      <PanelHeader title={title}>
        <span className="@max-xl:hidden">
          <MonthsLegend />
        </span>
      </PanelHeader>
      <div className="flex flex-1 flex-col px-4 pb-4 md:px-5">
        <span className="@xl:hidden">
          <MonthsLegend />
        </span>
        <MonthsChart months={months} className="mt-3 min-h-40 flex-1" />
      </div>
    </Panel>
  )
}

function RecentPayments({ payments }: { payments: RecentPayment[] }) {
  return (
    <Panel className="min-w-0">
      <PanelHeader title="Последние оплаты" />
      <PaymentList payments={payments} />
    </Panel>
  )
}

/** Payments of the last year against the due dates of their invoices. */
function Discipline({ client }: { client: Client }) {
  const discipline = useYear(client)?.discipline
  if (!discipline?.payments) return null
  const { payments, on_time, average_delay } = discipline
  const late = payments - on_time
  const rows = [
    { label: 'В срок', count: on_time, color: 'var(--success)' },
    { label: 'С опозданием', count: late, color: 'var(--aging-2)' },
  ]
  return (
    <Panel>
      <PanelHeader title="Платёжная дисциплина" note="за год" />
      <div className="px-4 pt-1 pb-3 md:px-5">
        <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          {rows.map(({ label, count, color }) =>
            count ? (
              <span
                key={label}
                className="min-w-1 basis-0 rounded-[2px]"
                style={{ flexGrow: count, backgroundColor: color }}
              />
            ) : null,
          )}
        </div>
        <ul className="mt-2 text-sm">
          {rows.map(({ label, count, color }) => (
            <li key={label} className="flex min-h-8 items-center gap-2.5">
              <span
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ backgroundColor: color }}
                aria-hidden
              />
              <span className="flex-1">{label}</span>
              <span className="font-medium">{plural(count, 'платёж', 'платежа', 'платежей')}</span>
              <span className="text-muted w-9 text-right text-xs tabular-nums">
                {Math.round((count / payments) * 100)}%
              </span>
            </li>
          ))}
        </ul>
        {late ? (
          <p className="text-muted border-separator mt-1 border-t pt-2.5 text-sm">
            Опаздывает в среднем на {days(average_delay)}
          </p>
        ) : null}
      </div>
    </Panel>
  )
}

function DebtByAge({ client }: { client: Client }) {
  const year = useYear(client)
  if (!year || toMinor(client.outstanding) === 0n) return null
  return (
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
  )
}

function Facts({ client }: { client: Client }) {
  const isOwner = useSession().data?.user?.role === 'owner'
  return (
    <Panel>
      <PanelHeader title="Сведения" />
      <div className="px-4 pb-4 text-sm md:px-5">
        {client.note ? (
          <p className="text-neutral-tone mb-3 whitespace-pre-line">{client.note}</p>
        ) : null}
        <dl className="grid gap-1.5">
          {isOwner ? <Line label="Менеджер">{client.manager.name}</Line> : null}
          <Line label="Клиент с">{formatDate(toIso(new Date(client.created_at)))}</Line>
        </dl>
      </div>
    </Panel>
  )
}

function PhoneView({ client }: { client: Client }) {
  return (
    <div className="grid grid-cols-1 gap-3">
      <Panel className="p-4 pt-2">
        <ClientHead client={client} Heading="h1" />
        <ActionRow className="mt-3">
          <ClientActions client={client} />
        </ActionRow>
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
        <CardSkeleton />
      </Panel>
    )
  }
  if (!isWide) return <PhoneView client={client} />
  return <WideView client={client} />
}

/**
 * Tiles instead of one long column. The chart takes whatever height its neighbours have,
 * so the columns end on one line without empty cards.
 */
function WideView({ client }: { client: Client }) {
  const isPanoramic = useIsPanoramic()
  const year = useYear(client)
  const months = isPanoramic ? year?.months : year?.months.slice(-6)
  // New clients have nothing to wait for.
  const loading = client.invoices_count ? (
    <Panel>
      <RowsSkeleton rows={3} />
    </Panel>
  ) : null
  const chart = !year ? (
    loading
  ) : months && isActive(months) ? (
    <Turnover months={months} title={isPanoramic ? 'Динамика за год' : 'Динамика за полгода'} />
  ) : null
  const payments = year?.recent_payments.length ? (
    <RecentPayments payments={year.recent_payments.slice(0, isPanoramic ? 6 : 4)} />
  ) : null
  const aside = (
    <>
      {year ? (
        <>
          <Discipline client={client} />
          <DebtByAge client={client} />
        </>
      ) : (
        loading
      )}
      <Facts client={client} />
    </>
  )

  if (isPanoramic) {
    return (
      <div className="grid grid-cols-1 gap-4">
        <Summary client={client} />
        {/* Flex rather than a grid: a client without any turnover leaves no empty column. */}
        <div className="flex gap-4 *:flex *:min-w-0 *:flex-col *:gap-4">
          <div className="flex-[1.6]">
            <Invoices client={client} />
            {payments}
          </div>
          {chart ? <div className="flex-1">{chart}</div> : null}
          <div className="flex-[0.65] *:last:flex-1">{aside}</div>
        </div>
      </div>
    )
  }
  return (
    <div className="@container grid grid-cols-1 gap-4">
      <Summary client={client} />
      <div className="grid grid-cols-1 gap-4 @4xl:grid-cols-[minmax(0,1fr)_20rem] @[90rem]:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="@container flex min-w-0 flex-col gap-4">
          <Invoices client={client} />
          {chart || payments ? (
            <div className="grid grid-cols-1 gap-4 @xl:auto-cols-[minmax(0,1fr)] @xl:grid-flow-col @xl:grid-cols-none">
              {chart}
              {payments}
            </div>
          ) : null}
        </div>
        <div className="grid min-w-0 grid-cols-1 content-start gap-4 @xl:@max-4xl:grid-cols-2 @4xl:flex @4xl:flex-col @4xl:*:last:flex-1">
          {aside}
        </div>
      </div>
    </div>
  )
}
