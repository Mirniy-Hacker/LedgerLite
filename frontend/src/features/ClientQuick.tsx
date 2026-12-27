import { Drawer } from '@heroui/react'
import { useClient } from '@/api/queries'
import { QuickFallback } from '@/components/QuickFallback'
import { type QuickControls, QuickFrame } from '@/components/QuickFrame'
import { ClientActions, ClientHead, clientTabs } from './clientParts'

/** A client in the side panel: the debt, the open invoices and a call. */
export function ClientQuick({ id, controls }: { id: number; controls: QuickControls }) {
  const query = useClient(id)
  const client = query.data
  if (!client) return <QuickFallback query={query} controls={controls} title="Клиент" />
  return (
    <QuickFrame
      head={<ClientHead client={client} Heading={Drawer.Heading} {...controls} />}
      label="Подробности о клиенте"
      tabs={clientTabs(client)}
      actions={<ClientActions client={client} />}
      isLong={client.open_invoices_count > 4}
    />
  )
}
