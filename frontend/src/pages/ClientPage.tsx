import { useParams } from 'react-router'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { BackLink } from '@/components/BackLink'
import { ClientView } from '@/features/ClientView'

export function ClientPage() {
  const id = Number(useParams().id)
  return (
    <>
      <BackLink fallback="/clients">{t(common.back)}</BackLink>
      <ClientView key={id} id={id} />
    </>
  )
}
