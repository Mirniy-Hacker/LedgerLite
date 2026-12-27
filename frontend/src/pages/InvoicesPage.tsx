import { Button } from '@heroui/react'
import { Plus, ReceiptText } from 'lucide-react'
import { useInvoices, useSession } from '@/api/queries'
import type { InvoiceState } from '@/api/types'
import { cx, EmptyNote, LoadError, Panel, RowsSkeleton } from '@/components/bits'
import { MoreButton } from '@/components/MoreButton'
import { Toolbar } from '@/components/Toolbar'
import { useActions } from '@/features/actions'
import { InvoiceTable } from '@/features/InvoiceTable'
import { type Message, t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { invoiceList } from '@/i18n/messages/lists'
import { useManagerFilter } from '@/lib/filters'
import { useParam, useSearchParam } from '@/lib/hooks'
import { INVOICE_STATES } from '@/lib/labels'

const SORTS: { id: string; label: Message }[] = [
  { id: '-issued_on', label: invoiceList.newest },
  { id: 'issued_on', label: invoiceList.oldest },
  { id: 'due_on', label: invoiceList.dueSoonest },
  { id: '-due_on', label: invoiceList.dueLatest },
  { id: '-balance', label: invoiceList.largestBalance },
  { id: 'balance', label: invoiceList.smallestBalance },
  { id: '-amount', label: invoiceList.largestAmount },
  { id: 'amount', label: invoiceList.smallestAmount },
  { id: 'client', label: invoiceList.clientAz },
  { id: '-client', label: invoiceList.clientZa },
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
        title={t(common.invoices)}
        count={invoices.data?.pages[0].count}
        search={{ label: t(invoiceList.search), ...search }}
        filters={[
          {
            id: 'state',
            label: t(invoiceList.invoiceStatus),
            value: state,
            onChange: setState,
            options: INVOICE_STATES.map(({ id, label }) => ({ id, label: t(label) })),
            isInline: true,
          },
          ...filters,
        ]}
        sorting={{ ...sorting, options: SORTS.map(({ id, label }) => ({ id, label: t(label) })) }}
      >
        <Button onPress={() => createInvoice()}>
          <Plus />
          {t(common.newInvoice)}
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
            title={t(isFiltered ? common.nothingFound : invoiceList.empty)}
            action={
              isFiltered ? undefined : (
                <Button onPress={() => createInvoice()}>{t(invoiceList.createFirst)}</Button>
              )
            }
          >
            {isFiltered ? t(invoiceList.tryOther) : undefined}
          </EmptyNote>
        )}
      </Panel>
      <MoreButton query={invoices} />
    </>
  )
}
