import { createContext, type ReactNode, use, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import type { Client, Invoice, InvoiceDetail } from '@/api/types'
import { FormSheet } from '@/components/FormSheet'
import { ClientForm } from './ClientForm'
import { InvoiceForm } from './InvoiceForm'
import { PaymentForm } from './PaymentForm'

type Action =
  | { kind: 'payment'; invoice: Invoice }
  | { kind: 'invoice'; client?: Client; invoice?: InvoiceDetail }
  | { kind: 'client'; client?: Client }

interface Actions {
  pay: (invoice: Invoice) => void
  createInvoice: (client?: Client) => void
  editInvoice: (invoice: InvoiceDetail) => void
  createClient: () => void
  editClient: (client: Client) => void
}

const ActionsContext = createContext<Actions | null>(null)

export function useActions() {
  const actions = use(ActionsContext)
  if (!actions) throw new Error('useActions must be used inside ActionsProvider')
  return actions
}

const TITLES = {
  payment: () => 'Внести оплату',
  invoice: (editing: boolean) => (editing ? 'Изменить счёт' : 'Новый счёт'),
  client: (editing: boolean) => (editing ? 'Изменить клиента' : 'Новый клиент'),
}

/** The everyday operations, one tap away from any screen. */
export function ActionsProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [action, setAction] = useState<Action | null>(null)
  // Kept apart from the action so the content stays put while the sheet closes.
  const [isOpen, setOpen] = useState(false)

  const actions = useMemo<Actions>(() => {
    const start = (next: Action) => {
      setAction(next)
      setOpen(true)
    }
    return {
      pay: (invoice) => start({ kind: 'payment', invoice }),
      createInvoice: (client) => start({ kind: 'invoice', client }),
      editInvoice: (invoice) => start({ kind: 'invoice', invoice }),
      createClient: () => start({ kind: 'client' }),
      editClient: (client) => start({ kind: 'client', client }),
    }
  }, [])

  const close = () => setOpen(false)
  const isEditing =
    action?.kind === 'invoice' ? !!action.invoice : action?.kind === 'client' && !!action.client

  return (
    <ActionsContext value={actions}>
      {children}
      <FormSheet
        isOpen={isOpen}
        onOpenChange={setOpen}
        title={action ? TITLES[action.kind](isEditing) : ''}
      >
        {action?.kind === 'payment' ? (
          <PaymentForm invoice={action.invoice} onDone={close} />
        ) : action?.kind === 'invoice' ? (
          <InvoiceForm
            invoice={action.invoice}
            client={action.client}
            onDone={(saved) => {
              close()
              if (!action.invoice) void navigate(`/invoices/${saved.id}`)
            }}
          />
        ) : action?.kind === 'client' ? (
          <ClientForm
            client={action.client}
            onDone={(saved) => {
              close()
              if (!action.client) void navigate(`/clients/${saved.id}`)
            }}
          />
        ) : null}
      </FormSheet>
    </ActionsContext>
  )
}
