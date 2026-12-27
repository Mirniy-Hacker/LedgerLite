import { Drawer } from '@heroui/react'
import { useInvoice } from '@/api/queries'
import { type QuickControls, QuickFrame } from '@/components/QuickFrame'
import { QuickFallback } from '@/components/QuickFallback'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { invoiceCard } from '@/i18n/messages/invoice'
import { InvoiceActions, InvoiceHead, invoiceTabs } from './invoiceParts'
import { isOpenInvoice } from './menus'

/** An invoice in the side panel: enough to decide and to act, the page has the rest. */
export function InvoiceQuick({ id, controls }: { id: number; controls: QuickControls }) {
  const query = useInvoice(id)
  const invoice = query.data
  if (!invoice) return <QuickFallback query={query} controls={controls} title={t(common.invoice)} />
  return (
    <QuickFrame
      head={<InvoiceHead invoice={invoice} Heading={Drawer.Heading} {...controls} />}
      label={t(invoiceCard.details)}
      tabs={invoiceTabs(invoice)}
      actions={isOpenInvoice(invoice) ? <InvoiceActions invoice={invoice} /> : null}
      isLong={invoice.payments.length > 4}
    />
  )
}
