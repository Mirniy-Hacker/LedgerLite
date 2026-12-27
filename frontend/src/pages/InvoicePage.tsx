import { useParams } from 'react-router'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { BackLink } from '@/components/BackLink'
import { InvoiceView } from '@/features/InvoiceView'

export function InvoicePage() {
  const id = Number(useParams().id)
  return (
    <>
      <BackLink fallback="/invoices">{t(common.back)}</BackLink>
      <InvoiceView key={id} id={id} />
    </>
  )
}
