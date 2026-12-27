import { toast } from '@heroui/react'
import { createContext, type ReactNode, use, useMemo, useState } from 'react'
import { useCancelRefund, useSetStatus, useVoidPayment } from '@/api/queries'
import type { Client, Invoice, Payment } from '@/api/types'
import { FormSheet } from '@/components/FormSheet'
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
      return 'Внести оплату'
    case 'invoice':
      return action.invoice ? 'Изменить счёт' : 'Новый счёт'
    case 'client':
      return action.client ? 'Изменить клиента' : 'Новый клиент'
    case 'refund':
      return 'Оформить возврат'
    case 'void':
      return 'Аннулировать оплату'
    default:
      return ''
  }
}

const showError = (error: unknown) =>
  toast.danger(error instanceof Error ? error.message : 'Не получилось. Повторите попытку.')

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
          { onSuccess: () => toast.success('Отмечено: ждём оплаты'), onError: showError },
        ),
      markIssued: ({ id }) => setStatus({ id, status: 'issued' }, { onError: showError }),
      cancelRefund: ({ id }) =>
        cancelRefund(id, {
          onSuccess: () => toast.success('Возврат отменён'),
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
            placeholder="Например, клиент отказался от услуги"
            submitLabel={`Оформить возврат на ${formatMoney(action.invoice.paid_amount)}`}
            isPending={isRefunding}
            onSubmit={(comment, onError) =>
              setStatus(
                { id: action.invoice.id, status: 'refunded', comment },
                {
                  onSuccess: () => {
                    close()
                    toast.success('Возврат оформлен')
                  },
                  onError,
                },
              )
            }
          >
            Это отметка в учёте: деньги клиенту нужно вернуть отдельно, через банк или кассу. Счёт
            закроется и уйдёт из задолженностей, а история оплат сохранится.
          </ReasonForm>
        )
      case 'void':
        return (
          <ReasonForm
            placeholder="Например, внесена дважды"
            submitLabel="Аннулировать"
            isPending={isVoiding}
            onSubmit={(reason, onError) =>
              voidPayment(
                { id: action.payment.id, reason },
                {
                  onSuccess: () => {
                    close()
                    toast.success('Оплата аннулирована', { description: 'Остаток пересчитан' })
                  },
                  onError,
                },
              )
            }
          >
            Оплата {formatMoney(action.payment.amount)} от {formatDate(action.payment.paid_on)}{' '}
            перестанет учитываться, но останется в истории с пометкой.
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
