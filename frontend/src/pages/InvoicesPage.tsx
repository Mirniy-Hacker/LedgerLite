import { Button } from '@heroui/react'
import { ReceiptText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useInvoices, useSession } from '@/api/queries'
import type { InvoiceState } from '@/api/types'
import { cx, EmptyNote, LoadError, PageHeader, Panel, RowsSkeleton } from '@/components/bits'
import { InvoiceRow } from '@/components/InvoiceRow'
import { ManagerFilter } from '@/components/ManagerFilter'
import { MoreButton } from '@/components/MoreButton'
import { SearchInput } from '@/components/SearchInput'
import { useActions } from '@/features/actions'
import { useDebounced, useManagerParam, useParam } from '@/lib/hooks'

const STATES: { id: InvoiceState; label: string }[] = [
  { id: '', label: 'Все' },
  { id: 'overdue', label: 'Просрочены' },
  { id: 'open', label: 'К оплате' },
  { id: 'issued', label: 'Выставлены' },
  { id: 'awaiting', label: 'Ждём оплаты' },
  { id: 'partial', label: 'Частично' },
  { id: 'paid', label: 'Оплачены' },
  { id: 'refunded', label: 'Возврат' },
]

export function InvoicesPage() {
  const isOwner = useSession().data?.user?.role === 'owner'
  const { createInvoice } = useActions()
  const [manager, setManager] = useManagerParam()
  const [stateParam, setState] = useParam('state')
  const [searchParam, setSearchParam] = useParam('q')
  const [search, setSearch] = useState(searchParam)
  const debounced = useDebounced(search.trim())
  useEffect(() => {
    if (debounced !== searchParam) setSearchParam(debounced)
  }, [debounced]) // only typing drives the URL
  useEffect(() => {
    if (searchParam !== debounced) setSearch(searchParam)
  }, [searchParam]) // Back and the section tab drive the field

  const state = STATES.some((s) => s.id === stateParam) ? (stateParam as InvoiceState) : ''
  const invoices = useInvoices({ state, manager, search: debounced })
  const rows = invoices.data?.pages.flatMap((page) => page.results) ?? []
  const isFiltered = !!(state || manager || debounced)

  return (
    <>
      <PageHeader title="Счета">
        <div className="mt-2 grid grid-cols-1 gap-2.5 md:mt-4 md:flex">
          <SearchInput label="Клиент, номер или назначение" value={search} onChange={setSearch} />
          <ManagerFilter value={manager} onChange={setManager} className="md:w-60" />
        </div>
        <div
          role="group"
          aria-label="Статус счёта"
          className="scrollbar-none -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0"
        >
          {STATES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={state === id}
              onClick={() => setState(id)}
              className={cx(
                'h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-sm font-medium transition-colors pointer-coarse:h-11',
                state === id
                  ? 'bg-foreground text-background'
                  : 'bg-surface text-neutral-tone shadow-surface hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </PageHeader>

      <Panel className={cx('transition-opacity', invoices.isPlaceholderData && 'opacity-60')}>
        {invoices.isPending ? (
          <RowsSkeleton />
        ) : invoices.isError && !invoices.data ? (
          <LoadError error={invoices.error} retry={() => invoices.refetch()} />
        ) : rows.length ? (
          <ul className="divide-separator divide-y">
            {rows.map((invoice) => (
              <InvoiceRow
                key={invoice.id}
                invoice={invoice}
                heading="client"
                showManager={isOwner && !manager}
              />
            ))}
          </ul>
        ) : (
          <EmptyNote
            icon={ReceiptText}
            title={isFiltered ? 'Ничего не нашлось' : 'Счетов пока нет'}
            action={
              isFiltered ? undefined : (
                <Button onPress={() => createInvoice()}>Создать первый счёт</Button>
              )
            }
          >
            {isFiltered ? 'Попробуйте другой статус или запрос.' : undefined}
          </EmptyNote>
        )}
      </Panel>
      <MoreButton query={invoices} />
    </>
  )
}
