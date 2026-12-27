import { Button } from '@heroui/react'
import { HandCoins } from 'lucide-react'
import { Link } from 'react-router'
import type { Invoice } from '@/api/types'
import { useActions } from '@/features/actions'
import { DueLabel, Money, StatusChip } from './bits'

const isOpen = (invoice: Invoice) => invoice.status !== 'paid' && invoice.status !== 'refunded'

export function PayButton({ invoice }: { invoice: Invoice }) {
  const { pay } = useActions()
  return (
    <Button
      variant="secondary"
      isIconOnly
      aria-label={`Внести оплату по счёту № ${invoice.number}`}
      className="bg-success-tone-soft text-accent relative z-10 size-11 shrink-0 md:w-auto md:px-4"
      onPress={() => pay(invoice)}
    >
      <HandCoins className="size-5" strokeWidth={1.8} />
      <span className="hidden text-sm md:inline">Оплата</span>
    </Button>
  )
}

/** The whole row opens the invoice; the button takes a payment right here. */
export function InvoiceRow({
  invoice,
  heading,
  showManager,
  hideStatus,
}: {
  invoice: Invoice
  heading: 'client' | 'title'
  showManager?: boolean
  hideStatus?: boolean
}) {
  const open = isOpen(invoice)
  const primary = heading === 'client' ? invoice.client.name : invoice.title
  const secondary = heading === 'client' ? invoice.title : `№ ${invoice.number}`
  return (
    <li className="hover:bg-surface-secondary relative grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-4 py-3.5 transition-colors md:grid-cols-[minmax(0,1fr)_10.5rem_8.5rem_6.75rem] md:gap-x-5 md:px-5">
      <div className="min-w-0 self-start">
        <Link
          to={`/invoices/${invoice.id}`}
          className="line-clamp-2 font-medium after:absolute after:inset-0"
        >
          {primary}
        </Link>
        <p className="text-muted mt-0.5 truncate text-sm">
          {secondary}
          {showManager ? ` · ${invoice.manager.name}` : null}
        </p>
      </div>
      <div className="self-start text-right md:col-start-3 md:row-start-1">
        <Money value={open ? invoice.balance : invoice.amount} className="block font-semibold" />
        {invoice.status === 'partial' ? (
          <p className="text-muted mt-0.5 text-sm">
            из <Money value={invoice.amount} />
          </p>
        ) : null}
      </div>
      {open || !hideStatus ? (
        <div className="col-span-2 row-start-2 mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm md:col-span-1 md:col-start-2 md:row-start-1 md:mt-0">
          {hideStatus ? null : <StatusChip status={invoice.status} />}
          {open ? <DueLabel invoice={invoice} /> : null}
        </div>
      ) : null}
      {open ? (
        <div className="col-start-3 row-span-2 row-start-1 md:col-start-4 md:row-span-1 md:justify-self-end">
          <PayButton invoice={invoice} />
        </div>
      ) : null}
    </li>
  )
}
