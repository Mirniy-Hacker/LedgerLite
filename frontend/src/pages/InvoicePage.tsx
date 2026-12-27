import { useParams } from 'react-router'
import { BackLink } from '@/components/BackLink'
import { InvoiceView } from '@/features/InvoiceView'

export function InvoicePage() {
  const id = Number(useParams().id)
  return (
    <>
      <BackLink fallback="/invoices">Назад</BackLink>
      <InvoiceView key={id} id={id} Heading="h1" />
    </>
  )
}
