import { Button } from '@heroui/react'
import { Plus, ReceiptText } from 'lucide-react'
import { useInvoices, useSession } from '@/api/queries'
import type { InvoiceState } from '@/api/types'
import { cx, EmptyNote, LoadError, Panel, RowsSkeleton } from '@/components/bits'
import { MoreButton } from '@/components/MoreButton'
import { type SortOption, Toolbar } from '@/components/Toolbar'
import { useActions } from '@/features/actions'
import { InvoiceTable } from '@/features/InvoiceTable'
import { useManagerFilter } from '@/lib/filters'
import { useParam, useSearchParam } from '@/lib/hooks'
import { INVOICE_STATES } from '@/lib/labels'

const SORTS: SortOption[] = [
  { id: '-issued_on', label: 'Сначала новые' },
  { id: 'issued_on', label: 'Сначала старые' },
  { id: 'due_on', label: 'Ближайший срок' },
  { id: '-due_on', label: 'Дальний срок' },
  { id: '-balance', label: 'Больший остаток' },
  { id: 'balance', label: 'Меньший остаток' },
  { id: '-amount', label: 'Большая сумма' },
  { id: 'amount', label: 'Меньшая сумма' },
  { id: 'client', label: 'Клиент, А–Я' },
  { id: '-client', label: 'Клиент, Я–А' },
]

export function InvoicesPage() {
  const isOwner = useSession().data?.user?.role === 'owner'
  const { createInvoice } = useActions()
  const { manager, filters } = useManagerFilter()
  const [stateParam, setState] = useParam('state')
  const [sortParam, setSort] = useParam('sort')
  const search = useSearchParam()

  const state = INVOICE_STATES.some((s) => s.id === stateParam) ? (stateParam as InvoiceState) : ''
  const sort = SORTS.some((s) => s.id === sortParam) ? sortParam : SORTS[0].id
  const sorting = {
    value: sort,
    onChange: (value: string) => setSort(value === SORTS[0].id ? '' : value),
  }
  const invoices = useInvoices({ state, manager, search: search.value, ordering: sort })
  const rows = invoices.data?.pages.flatMap((page) => page.results) ?? []
  const isFiltered = !!(state || manager || search.value)

  return (
    <>
      <Toolbar
        title="Счета"
        count={invoices.data?.pages[0].count}
        search={{ label: 'Клиент, номер или назначение', ...search }}
        filters={[
          {
            id: 'state',
            label: 'Статус счёта',
            value: state,
            onChange: setState,
            options: INVOICE_STATES,
            isInline: true,
          },
          ...filters,
        ]}
        sorting={{ ...sorting, options: SORTS }}
      >
        <Button onPress={() => createInvoice()}>
          <Plus />
          Новый счёт
        </Button>
      </Toolbar>

      <Panel className={cx('transition-opacity', invoices.isPlaceholderData && 'opacity-60')}>
        {invoices.isPending ? (
          <RowsSkeleton rows={10} />
        ) : invoices.isError && !invoices.data ? (
          <LoadError error={invoices.error} retry={() => invoices.refetch()} />
        ) : rows.length ? (
          <InvoiceTable
            invoices={rows}
            heading="client"
            showManager={isOwner && !manager}
            sorting={sorting}
            isSticky
          />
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
