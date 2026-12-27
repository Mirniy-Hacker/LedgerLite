import { toast } from '@heroui/react'
import { createContext, type ReactNode, use, useMemo, useState } from 'react'
import { useCancelRefund, useSetStatus, useVoidPayment } from '@/api/queries'
import type { Client, Invoice, Payment } from '@/api/types'
import { FormSheet } from '@/components/FormSheet'
import { t } from '@/i18n'
import { common, labels } from '@/i18n/messages/common'
import { actions as texts } from '@/i18n/messages/forms'
import { formatDate } from '@/lib/dates'
import { usePeek } from '@/lib/hooks'
import { formatMoney } from '@/lib/money'
import { ClientForm } from './ClientForm'
import { InvoiceForm } from './InvoiceForm'
import { PaymentForm } from './PaymentForm'
import { ReasonForm } from './ReasonForm'

type Action =
  | { kind: 'payment'; invoice: Invoice }
  | { kind: 'invoice'; client?: Client; invoice?: Invoice }
  | { kind: 'client'; client?: Client }
  | { kind: 'refund'; invoice: Invoice }
  | { kind: 'void'; payment: Payment }

interface Actions {
  pay: (invoice: Invoice) => void
  createInvoice: (client?: Client) => void
  editInvoice: (invoice: Invoice) => void
  createClient: () => void
  editClient: (client: Client) => void
  markSent: (invoice: Invoice) => void
  markIssued: (invoice: Invoice) => void
  /** The invoice whose status is being changed right now. */
  changing: number | null
  refund: (invoice: Invoice) => void
  cancelRefund: (invoice: Invoice) => void
  voidPayment: (payment: Payment) => void
}

const ActionsContext = createContext<Actions | null>(null)

export function useActions() {
  const actions = use(ActionsContext)
  if (!actions) throw new Error('useActions must be used inside ActionsProvider')
  return actions
}

function titleOf(action: Action | null) {
  switch (action?.kind) {
    case 'payment':
      return t(common.recordPayment)
    case 'invoice':
      return t(action.invoice ? common.editInvoice : common.newInvoice)
    case 'client':
      return t(action.client ? common.editClient : common.newClient)
    case 'refund':
      return t(common.recordRefund)
    case 'void':
      return t(texts.voidPayment)
    default:
      return ''
  }
}

const showError = (error: unknown) =>
  toast.danger(error instanceof Error ? error.message : t(texts.failed))

/** Every operation of the product, available from any screen, row and menu. */
export function ActionsProvider({ children }: { children: ReactNode }) {
  const peek = usePeek()
  const [action, setAction] = useState<Action | null>(null)
  // Kept apart from the action so the content stays put while the sheet closes.
  const [isOpen, setOpen] = useState(false)
  const { mutate: setStatus, isPending: isRefunding, variables: status } = useSetStatus()
  const changing = isRefunding ? (status?.id ?? null) : null
  const { mutate: cancelRefund } = useCancelRefund()
  const { mutate: voidPayment, isPending: isVoiding } = useVoidPayment()

  const actions = useMemo<Actions>(() => {
    const start = (next: Action) => {
      setAction(next)
      setOpen(true)
    }
    return {
      changing,
      pay: (invoice) => start({ kind: 'payment', invoice }),
      createInvoice: (client) => start({ kind: 'invoice', client }),
      editInvoice: (invoice) => start({ kind: 'invoice', invoice }),
      createClient: () => start({ kind: 'client' }),
      editClient: (client) => start({ kind: 'client', client }),
      refund: (invoice) => start({ kind: 'refund', invoice }),
      voidPayment: (payment) => start({ kind: 'void', payment }),
      markSent: ({ id }) =>
        setStatus(
          { id, status: 'awaiting' },
          { onSuccess: () => toast.success(t(texts.markedAwaiting)), onError: showError },
        ),
      markIssued: ({ id }) => setStatus({ id, status: 'issued' }, { onError: showError }),
      cancelRefund: ({ id }) =>
        cancelRefund(id, {
          onSuccess: () => toast.success(t(labels.eventRefundCancelled)),
          onError: showError,
        }),
    }
  }, [setStatus, cancelRefund, changing])

  const close = () => setOpen(false)

  function content() {
    switch (action?.kind) {
      case 'payment':
        return <PaymentForm invoice={action.invoice} onDone={close} />
      case 'invoice':
        return (
          <InvoiceForm
            invoice={action.invoice}
            client={action.client}
            onDone={(saved) => {
              close()
              if (!action.invoice) peek.open('invoice', saved.id)
            }}
          />
        )
      case 'client':
        return (
          <ClientForm
            client={action.client}
            onDone={(saved) => {
              close()
              if (!action.client) peek.open('client', saved.id)
            }}
          />
        )
      case 'refund':
        return (
          <ReasonForm
            placeholder={t(texts.refundExample)}
            submitLabel={t(texts.refundOf, { amount: formatMoney(action.invoice.paid_amount) })}
            isPending={isRefunding}
            onSubmit={(comment, onError) =>
              setStatus(
                { id: action.invoice.id, status: 'refunded', comment },
                {
                  onSuccess: () => {
                    close()
                    toast.success(t(texts.refundRecorded))
                  },
                  onError,
                },
              )
            }
          >
            {t(texts.refundNote)}
          </ReasonForm>
        )
      case 'void':
        return (
          <ReasonForm
            placeholder={t(texts.voidExample)}
            submitLabel={t(texts.void)}
            isPending={isVoiding}
            onSubmit={(reason, onError) =>
              voidPayment(
                { id: action.payment.id, reason },
                {
                  onSuccess: () => {
                    close()
                    toast.success(t(labels.eventVoided), { description: t(texts.balanceUpdated) })
                  },
                  onError,
                },
              )
            }
          >
            {t(texts.voidNote, {
              amount: formatMoney(action.payment.amount),
              date: formatDate(action.payment.paid_on),
            })}
          </ReasonForm>
        )
      default:
        return null
    }
  }

  return (
    <ActionsContext value={actions}>
      {children}
      <FormSheet isOpen={isOpen} onOpenChange={setOpen} title={titleOf(action)}>
        {content()}
      </FormSheet>
    </ActionsContext>
  )
}
