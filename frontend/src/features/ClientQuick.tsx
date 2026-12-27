import { Drawer } from '@heroui/react'
import { useClient } from '@/api/queries'
import { QuickFallback } from '@/components/QuickFallback'
import { type QuickControls, QuickFrame } from '@/components/QuickFrame'
import { t } from '@/i18n'
import { clients as texts } from '@/i18n/messages/clients'
import { common } from '@/i18n/messages/common'
import { ClientActions, ClientHead, clientTabs } from './clientParts'

/** A client in the side panel: the debt, the open invoices and a call. */
export function ClientQuick({ id, controls }: { id: number; controls: QuickControls }) {
  const query = useClient(id)
  const client = query.data
  if (!client) return <QuickFallback query={query} controls={controls} title={t(common.client)} />
  return (
    <QuickFrame
      head={<ClientHead client={client} Heading={Drawer.Heading} {...controls} />}
      label={t(texts.about)}
      tabs={clientTabs(client)}
      actions={<ClientActions client={client} />}
      isLong={client.open_invoices_count > 4}
    />
  )
}
