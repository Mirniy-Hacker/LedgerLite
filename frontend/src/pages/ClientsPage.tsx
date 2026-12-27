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
import { type SortOption, Toolbar } from '@/components/Toolbar'
import { useActions } from '@/features/actions'
import { telHref, useClientMenu } from '@/features/menus'
import { useManagerFilter } from '@/lib/filters'
import { useIsWide, useParam, usePeek, useSearchParam } from '@/lib/hooks'
import { toMinor } from '@/lib/money'

const SORTS: SortOption[] = [
  { id: 'name', label: 'Название, А–Я' },
  { id: '-name', label: 'Название, Я–А' },
  { id: '-outstanding', label: 'Больший долг' },
  { id: 'outstanding', label: 'Меньший долг' },
  { id: '-overdue', label: 'Большая просрочка' },
  { id: 'overdue', label: 'Меньшая просрочка' },
  { id: '-invoices_count', label: 'Больше счетов' },
  { id: 'invoices_count', label: 'Меньше счетов' },
]

function columnsFor(showManager: boolean): Column<Client>[] {
  const columns: (Column<Client> | false)[] = [
    {
      id: 'name',
      header: 'Клиент',
      sort: 'name',
      sortFirst: 'asc',
      cell: (client) => (
        <>
          <PeekLink
            kind="client"
            id={client.id}
            className="hover:text-accent block truncate leading-5 font-medium transition-colors"
          >
            {client.name}
          </PeekLink>
          <span className="text-muted block truncate text-xs">
            {client.contact_person || client.email || 'Без контактного лица'}
          </span>
        </>
      ),
    },
    {
      id: 'phone',
      header: 'Телефон',
      className: 'w-44 hidden @4xl:table-cell',
      cell: (client) =>
        client.phone ? (
          <a
            href={telHref(client.phone)}
            className="text-neutral-tone hover:text-accent whitespace-nowrap tabular-nums transition-colors"
          >
            {client.phone}
          </a>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    showManager && {
      id: 'manager',
      header: 'Менеджер',
      className: 'w-44 hidden @5xl:table-cell',
      cell: (client) => (
        <span className="text-neutral-tone block truncate">{client.manager.name}</span>
      ),
    },
    {
      id: 'invoices',
      header: 'Счета',
      className: 'w-28 hidden @2xl:table-cell',
      align: 'right',
      sort: 'invoices_count',
      cell: (client) => (
        <span className="tabular-nums">
          {client.open_invoices_count}
          <span className="text-muted"> из {client.invoices_count}</span>
        </span>
      ),
    },
    {
      id: 'outstanding',
      header: 'Долг',
      className: 'w-36',
      align: 'right',
      sort: 'outstanding',
      cell: (client) => <MoneyCell value={client.outstanding} className="font-semibold" />,
    },
    {
      id: 'overdue',
      header: 'Просрочено',
      className: 'w-36',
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
        <span className="text-muted self-start">Долгов нет</span>
      )}
      <div className="col-start-3 row-span-2 row-start-1">
        <MoreMenu {...menu} className="size-11" />
      </div>
      <div className="text-muted col-span-2 flex justify-between gap-3 text-xs leading-5">
        <span className="min-w-0 truncate">
          {[client.contact_person, showManager && client.manager.name]
            .filter(Boolean)
            .join(' · ') || 'Без контактного лица'}
        </span>
        {toMinor(client.overdue) > 0n ? (
          <span className="text-danger-tone shrink-0">
            просрочено <Money value={client.overdue} />
          </span>
        ) : hasDebt ? (
          <span className="shrink-0">в срок</span>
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
      aria-label={`Новый счёт для ${client.name}`}
      className="text-accent-soft-foreground min-w-8 px-0 @5xl:px-2.5"
      onPress={() => createInvoice(client)}
    >
      <FilePlus2 />
      <span className="hidden @5xl:inline">Счёт</span>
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
        title="Клиенты"
        count={clients.data?.pages[0].count}
        search={{ label: 'Название, контакт или телефон', ...search }}
        filters={filters}
        sorting={{ ...sorting, options: SORTS }}
      >
        <Button onPress={createClient}>
          <Plus />
          Новый клиент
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
            title={isFiltered ? 'Никого не нашлось' : 'Клиентов пока нет'}
            action={
              isFiltered ? undefined : (
                <Button onPress={createClient}>Добавить первого клиента</Button>
              )
            }
          >
            {isFiltered ? 'Проверьте запрос или выберите другого менеджера.' : undefined}
          </EmptyNote>
        ) : isWide ? (
          <div className="@container">
            <DataTable
              label="Клиенты"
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
