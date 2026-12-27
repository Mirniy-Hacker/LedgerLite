import type { RecentPayment } from '@/api/types'
import { Money, PeekLink } from '@/components/bits'
import { count, t } from '@/i18n'
import { common, units } from '@/i18n/messages/common'
import { formatDate } from '@/lib/dates'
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
    return <p className="text-muted px-4 pt-1 pb-4 text-sm md:px-5">{t(common.noPaymentsYet)}</p>
  }
  return (
    <ul className="@container" aria-label={count(payments.length, units.payment)}>
      {payments.map((payment) => (
        <li key={payment.id}>
          <PeekLink
            kind="invoice"
            id={payment.invoice}
            className="hover:bg-surface-secondary flex h-12 items-center gap-3 px-4 text-sm -outline-offset-2! transition-colors md:px-5"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">
                {showClient ? payment.client : t(common.invoiceNumber, { number: payment.number })}
              </span>
              <span className="text-muted block truncate text-xs @xl:hidden">
                {formatDate(payment.paid_on)} · {methodLabel(payment.method)}
                {showClient ? ` · ${t(common.numberOf, { number: payment.number })}` : ''}
              </span>
            </span>
            {/* The same facts in columns of their own where the list is wide. */}
            <span className="text-muted hidden w-24 shrink-0 @xl:block">
              {formatDate(payment.paid_on)}
            </span>
            <span className="text-muted hidden w-24 shrink-0 @xl:block">
              {methodLabel(payment.method)}
            </span>
            {showClient ? (
              <span className="text-muted hidden w-24 shrink-0 tabular-nums @2xl:block">
                {payment.number}
              </span>
            ) : null}
            <Money
              value={payment.amount}
              className="text-success-tone text-right font-semibold @xl:w-28"
            />
          </PeekLink>
        </li>
      ))}
    </ul>
  )
}
