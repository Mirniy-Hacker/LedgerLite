import { Button } from '@heroui/react'
import { ChevronRight, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useClients, useSession } from '@/api/queries'
import { cx, EmptyNote, LoadError, Money, PageHeader, Panel, RowsSkeleton } from '@/components/bits'
import { ManagerFilter } from '@/components/ManagerFilter'
import { MoreButton } from '@/components/MoreButton'
import { SearchInput } from '@/components/SearchInput'
import { useActions } from '@/features/actions'
import { useDebounced, useManagerParam, useParam } from '@/lib/hooks'
import { toMinor } from '@/lib/money'

export function ClientsPage() {
  const isOwner = useSession().data?.user?.role === 'owner'
  const { createClient } = useActions()
  const [manager, setManager] = useManagerParam()
  const [searchParam, setSearchParam] = useParam('q')
  const [search, setSearch] = useState(searchParam)
  const debounced = useDebounced(search.trim())
  useEffect(() => {
    if (debounced !== searchParam) setSearchParam(debounced)
  }, [debounced]) // only typing drives the URL
  useEffect(() => {
    if (searchParam !== debounced) setSearch(searchParam)
  }, [searchParam]) // Back and the section tab drive the field

  const clients = useClients({ manager, search: debounced })
  const rows = clients.data?.pages.flatMap((page) => page.results) ?? []
  const isFiltered = !!(manager || debounced)

  return (
    <>
      <PageHeader title="Клиенты">
        <div className="mt-2 grid grid-cols-1 gap-2.5 md:mt-4 md:flex">
          <SearchInput label="Название, контакт или телефон" value={search} onChange={setSearch} />
          <ManagerFilter value={manager} onChange={setManager} className="md:w-60" />
        </div>
      </PageHeader>

      <Panel className={cx('transition-opacity', clients.isPlaceholderData && 'opacity-60')}>
        {clients.isPending ? (
          <RowsSkeleton />
        ) : clients.isError && !clients.data ? (
          <LoadError error={clients.error} retry={() => clients.refetch()} />
        ) : rows.length ? (
          <ul className="divide-separator divide-y">
            {rows.map((client) => (
              <li key={client.id}>
                <Link
                  to={`/clients/${client.id}`}
                  className="hover:bg-surface-secondary flex items-center gap-3 px-4 py-3.5 -outline-offset-2! transition-colors md:px-5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-medium">{client.name}</span>
                    <span className="text-muted block truncate text-sm">
                      {[client.contact_person, isOwner && !manager && client.manager.name]
                        .filter(Boolean)
                        .join(' · ') || 'Без контактного лица'}
                    </span>
                  </span>
                  {toMinor(client.outstanding) > 0n ? (
                    <span className="shrink-0 text-right">
                      <Money value={client.outstanding} className="block font-semibold" />
                      {toMinor(client.overdue) > 0n ? (
                        <span className="text-danger-tone block text-sm">
                          просрочено <Money value={client.overdue} />
                        </span>
                      ) : (
                        <span className="text-muted block text-sm">в срок</span>
                      )}
                    </span>
                  ) : (
                    <span className="text-muted shrink-0 text-sm">Долгов нет</span>
                  )}
                  <ChevronRight className="text-muted hidden size-4 md:block" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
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
        )}
      </Panel>
      <MoreButton query={clients} />
    </>
  )
}
