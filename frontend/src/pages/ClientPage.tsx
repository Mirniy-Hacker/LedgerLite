import { useParams } from 'react-router'
import { BackLink } from '@/components/BackLink'
import { ClientView } from '@/features/ClientView'

export function ClientPage() {
  const id = Number(useParams().id)
  return (
    <>
      <BackLink fallback="/clients">Назад</BackLink>
      <ClientView key={id} id={id} Heading="h1" />
    </>
  )
}
