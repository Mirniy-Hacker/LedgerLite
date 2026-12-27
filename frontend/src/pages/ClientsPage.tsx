import { Button } from '@heroui/react'
import { FilePlus2, Plus, Users } from 'lucide-react'
import { useClients, useSession } from '@/api/queries'
import type { Client } from '@/api/types'
import {
  cx,
  EmptyNote,
  LoadError,
  Money,
  MoneyCell,
  Panel,
  PeekLink,
  RowsSkeleton,
} from '@/components/bits'
import { type Column, DataTable, useRowEvents } from '@/components/DataTable'
import { MoreMenu } from '@/components/Menu'
import { MoreButton } from '@/components/MoreButton'
import { Toolbar } from '@/components/Toolbar'
import { useActions } from '@/features/actions'
import { PhoneLink } from '@/features/InvoiceTable'
import { useClientMenu } from '@/features/menus'
import { type Message, rich, t } from '@/i18n'
import { clients as texts } from '@/i18n/messages/clients'
import { common } from '@/i18n/messages/common'
import { useManagerFilter } from '@/lib/filters'
import { useIsWide, useParam, usePeek, useSearchParam } from '@/lib/hooks'
import { toMinor } from '@/lib/money'

const SORTS: { id: string; label: Message }[] = [
  { id: 'name', label: texts.nameAsc },
  { id: '-name', label: texts.nameDesc },
  { id: '-outstanding', label: texts.debtDesc },
  { id: 'outstanding', label: texts.debtAsc },
  { id: '-overdue', label: texts.overdueDesc },
  { id: 'overdue', label: texts.overdueAsc },
  { id: '-invoices_count', label: texts.invoicesDesc },
  { id: 'invoices_count', label: texts.invoicesAsc },
]

const quiet = 'text-neutral-tone block truncate'
const nothing = <span className="text-muted">—</span>

const name = (client: Client) => (
  <PeekLink
    kind="client"
    id={client.id}
    className="hover:text-accent block truncate leading-5 font-medium transition-colors"
  >
    <span title={client.name}>{client.name}</span>
  </PeekLink>
)

function columnsFor(showManager: boolean): Column<Client>[] {
  const columns: (Column<Client> | false)[] = [
    {
      id: 'name',
      header: t(common.client),
      size: 14,
      isText: true,
      sort: 'name',
      sortFirst: 'asc',
      cell: (client) => (
        <>
          {name(client)}
          <span className="text-muted block truncate text-xs">
            {client.contact_person || client.email || t(texts.noContact)}
          </span>
        </>
      ),
    },
    {
      id: 'client',
      header: t(common.client),
      size: 14,
      isText: true,
      sort: 'name',
      sortFirst: 'asc',
      step: 4,
      replaces: 'name',
      cell: name,
    },
    {
      id: 'contact',
      header: t(common.contactPerson),
      size: 10,
      isText: true,
      step: 4,
      cell: (client) =>
        client.contact_person ? <span className={quiet}>{client.contact_person}</span> : nothing,
    },
    {
      id: 'phone',
      header: t(common.phone),
      size: 11,
      step: 2,
      cell: (client) => <PhoneLink phone={client.phone} />,
    },
    {
      id: 'email',
      header: t(common.email),
      size: 12.5,
      isText: true,
      step: 5,
      cell: (client) =>
        client.email ? (
          <a
            href={`mailto:${client.email}`}
            className={cx(quiet, 'hover:text-accent transition-colors')}
          >
            {client.email}
          </a>
        ) : (
          nothing
        ),
    },
    showManager && {
      id: 'manager',
      header: t(common.manager),
      size: 9.5,
      isText: true,
      step: 3,
      cell: (client) => <span className={quiet}>{client.manager.name}</span>,
    },
    {
      id: 'note',
      header: t(common.note),
      size: 18,
      isText: true,
      step: 6,
      cell: (client) =>
        client.note ? (
          <span className="text-muted block truncate" title={client.note}>
            {client.note}
          </span>
        ) : (
          nothing
        ),
    },
    {
      id: 'invoices',
      header: t(common.invoices),
      size: 6.5,
      step: 1,
      align: 'right',
      sort: 'invoices_count',
      cell: (client) => (
        <span className="tabular-nums">
          {client.open_invoices_count}
          <span className="text-muted"> {t(texts.ofTotal, { total: client.invoices_count })}</span>
        </span>
      ),
    },
    {
      id: 'outstanding',
      header: t(common.debt),
      size: 8.5,
      align: 'right',
      sort: 'outstanding',
      cell: (client) => <MoneyCell value={client.outstanding} className="font-semibold" />,
    },
    {
      id: 'overdue',
      header: t(common.overdue),
      size: 8.5,
      align: 'right',
      sort: 'overdue',
      cell: (client) => (
        <MoneyCell value={client.overdue} className="text-danger-tone font-medium" />
      ),
    },
  ]
  return columns.filter((column) => !!column)
}

function ClientListItem({ client, showManager }: { client: Client; showManager: boolean }) {
  const peek = usePeek()
  const menu = useClientMenu()(client)
  const hasDebt = toMinor(client.outstanding) > 0n
  const events = useRowEvents(
    () => menu,
    () => peek.open('client', client.id),
  )
  return (
    <li
      {...events}
      className="active:bg-surface-secondary grid grid-cols-[minmax(0,1fr)_auto_2.75rem] items-center gap-x-2 py-2 pr-2 pl-4 text-sm [-webkit-touch-callout:none]"
    >
      <PeekLink kind="client" id={client.id} className="min-w-0 truncate font-medium">
        {client.name}
      </PeekLink>
      {hasDebt ? (
        <Money value={client.outstanding} className="self-start text-right font-semibold" />
      ) : (
        <span className="text-muted self-start">{t(texts.noDebt)}</span>
      )}
      <div className="col-start-3 row-span-2 row-start-1">
        <MoreMenu {...menu} className="size-11" />
      </div>
      <div className="text-muted col-span-2 flex justify-between gap-3 text-xs leading-5">
        <span className="min-w-0 truncate">
          {[client.contact_person, showManager && client.manager.name]
            .filter(Boolean)
            .join(' · ') || t(texts.noContact)}
        </span>
        {toMinor(client.overdue) > 0n ? (
          <span className="text-danger-tone shrink-0">
            {rich(texts.overdueAmount, { amount: <Money value={client.overdue} /> })}
          </span>
        ) : hasDebt ? (
          <span className="shrink-0">{t(texts.debtNotDue)}</span>
        ) : null}
      </div>
    </li>
  )
}

function ClientQuickAction({ client }: { client: Client }) {
  const { createInvoice } = useActions()
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={t(texts.newInvoiceFor, { client: client.name })}
      className="text-accent-soft-foreground min-w-8 px-0 @5xl:px-2.5"
      onPress={() => createInvoice(client)}
    >
      <FilePlus2 />
      <span className="hidden @5xl:inline">{t(common.invoice)}</span>
    </Button>
  )
}

export function ClientsPage() {
  const isOwner = useSession().data?.user?.role === 'owner'
  const isWide = useIsWide()
  const { createClient } = useActions()
  const { manager, filters } = useManagerFilter()
  const peek = usePeek()
  const menu = useClientMenu()
  const search = useSearchParam()
  const [sortParam, setSort] = useParam('sort')
  const sort = SORTS.some((s) => s.id === sortParam) ? sortParam : SORTS[0].id
  const sorting = {
    value: sort,
    onChange: (value: string) => setSort(value === SORTS[0].id ? '' : value),
  }

  const clients = useClients({ manager, search: search.value, ordering: sort })
  const rows = clients.data?.pages.flatMap((page) => page.results) ?? []
  const isFiltered = !!(manager || search.value)
  const showManager = isOwner && !manager

  return (
    <>
      <Toolbar
        title={t(common.clients)}
        count={clients.data?.pages[0].count}
        search={{ label: t(texts.searchBy), ...search }}
        filters={filters}
        sorting={{
          ...sorting,
          options: SORTS.map(({ id, label }) => ({ id, label: t(label) })),
        }}
      >
        <Button onPress={createClient}>
          <Plus />
          {t(common.newClient)}
        </Button>
      </Toolbar>

      <Panel className={cx('transition-opacity', clients.isPlaceholderData && 'opacity-60')}>
        {clients.isPending ? (
          <RowsSkeleton rows={10} />
        ) : clients.isError && !clients.data ? (
          <LoadError error={clients.error} retry={() => clients.refetch()} />
        ) : !rows.length ? (
          <EmptyNote
            icon={Users}
            title={t(isFiltered ? texts.nobodyFound : texts.noClientsYet)}
            action={
              isFiltered ? undefined : <Button onPress={createClient}>{t(texts.addFirst)}</Button>
            }
          >
            {isFiltered ? t(texts.nobodyFoundNote) : undefined}
          </EmptyNote>
        ) : isWide ? (
          <div className="@container">
            <DataTable
              label={t(common.clients)}
              columns={columnsFor(showManager)}
              rows={rows}
              rowKey={(client) => client.id}
              sorting={sorting}
              menu={menu}
              onOpen={(client) => peek.open('client', client.id)}
              quickAction={(client) => <ClientQuickAction client={client} />}
              isSticky
            />
          </div>
        ) : (
          <ul className="divide-separator divide-y">
            {rows.map((client) => (
              <ClientListItem key={client.id} client={client} showManager={showManager} />
            ))}
          </ul>
        )}
      </Panel>
      <MoreButton query={clients} />
    </>
  )
}
