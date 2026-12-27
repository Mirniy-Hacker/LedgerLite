import type { RecentPayment } from '@/api/types'
import { Money, PeekLink } from '@/components/bits'
import { formatDate, plural } from '@/lib/dates'
import { methodLabel } from '@/lib/labels'

/** Money that has come; every line is 48px high and opens its invoice. */
export function PaymentList({
  payments,
  showClient,
}: {
  payments: RecentPayment[]
  showClient?: boolean
}) {
  if (!payments.length) {
    return <p className="text-muted px-4 pt-1 pb-4 text-sm md:px-5">Оплат ещё не было.</p>
  }
  return (
    <ul aria-label={plural(payments.length, 'платёж', 'платежа', 'платежей')}>
      {payments.map((payment) => (
        <li key={payment.id}>
          <PeekLink
            kind="invoice"
            id={payment.invoice}
            className="hover:bg-surface-secondary flex h-12 items-center gap-3 px-4 text-sm -outline-offset-2! transition-colors md:px-5"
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
