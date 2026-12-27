import { toast } from '@heroui/react'
import {
  Copy,
  Eye,
  FilePlus2,
  HandCoins,
  Maximize2,
  Pencil,
  Phone,
  RotateCcw,
  Send,
  Undo2,
  UserRound,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { useSession } from '@/api/queries'
import type { Client, ClientBrief, Invoice } from '@/api/types'
import type { RowMenu } from '@/components/DataTable'
import { entries } from '@/components/Menu'
import { usePeek } from '@/lib/hooks'
import { useActions } from './actions'

export const isOpenInvoice = (invoice: Invoice) =>
  invoice.status !== 'paid' && invoice.status !== 'refunded'

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

async function copy(text: string, message = `Скопировано: ${text}`) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(message)
  } catch {
    toast.danger('Не удалось скопировать')
  }
}

/** Everything needed to reach a client, a line each, ready for a messenger or a letter. */
export const copyContacts = (client: Client) =>
  copy(
    [client.name, client.contact_person, client.phone, client.email].filter(Boolean).join('\n'),
    'Контакты скопированы',
  )

/** One list of operations per record, whatever opens it: ⋮, right click or the card itself. */
export function useInvoiceMenu({ inCard = false } = {}) {
  const isOwner = useSession().data?.user?.role === 'owner'
  const actions = useActions()
  const peek = usePeek()
  const navigate = useNavigate()

  return (invoice: Invoice): RowMenu => {
    const isRefunded = invoice.status === 'refunded'
    const hasPayments = invoice.status === 'partial' || invoice.status === 'paid'
    return {
      label: inCard ? 'Действия со счётом' : `Действия со счётом № ${invoice.number}`,
      items: entries(
        !inCard &&
          isOpenInvoice(invoice) && {
            id: 'pay',
            label: 'Внести оплату',
            icon: HandCoins,
            run: () => actions.pay(invoice),
          },
        !inCard && {
          id: 'open',
          label: 'Посмотреть счёт',
          icon: Eye,
          run: () => peek.open('invoice', invoice.id),
        },
        !inCard && {
          id: 'client',
          label: 'Посмотреть клиента',
          icon: UserRound,
          run: () => peek.open('client', invoice.client.id),
        },
        !isRefunded && {
          id: 'edit',
          label: 'Изменить счёт',
          icon: Pencil,
          run: () => actions.editInvoice(invoice),
        },
        !inCard &&
          invoice.status === 'issued' && {
            id: 'sent',
            label: 'Отправлен, ждём оплаты',
            icon: Send,
            run: () => actions.markSent(invoice),
          },
        invoice.status === 'awaiting' && {
          id: 'issued',
          label: 'Вернуть в «Выставлен»',
          icon: Undo2,
          run: () => actions.markIssued(invoice),
        },
        {
          id: 'copy',
          label: 'Скопировать номер',
          icon: Copy,
          run: () => void copy(invoice.number),
        },
        !inCard && {
          id: 'page',
          label: 'Открыть страницу счёта',
          icon: Maximize2,
          run: () => void navigate(`/invoices/${invoice.id}`),
        },
        isOwner &&
          hasPayments && {
            id: 'refund',
            label: 'Оформить возврат',
            icon: RotateCcw,
            danger: true,
            run: () => actions.refund(invoice),
          },
        isOwner &&
          isRefunded && {
            id: 'cancel',
            label: 'Отменить возврат',
            icon: Undo2,
            run: () => actions.cancelRefund(invoice),
          },
      ),
    }
  }
}

/** Lists that only know a client briefly leave out what needs the whole record. */
export function useClientMenu({ inCard = false } = {}) {
  const actions = useActions()
  const peek = usePeek()
  const navigate = useNavigate()

  return (client: ClientBrief & Partial<Client>): RowMenu => {
    const whole = client.manager && client.created_at ? (client as Client) : null
    return {
      label: inCard ? 'Действия с клиентом' : `Действия с клиентом ${client.name}`,
      items: entries(
        !inCard && {
          id: 'open',
          label: 'Посмотреть клиента',
          icon: Eye,
          run: () => peek.open('client', client.id),
        },
        !inCard &&
          whole && {
            id: 'invoice',
            label: 'Новый счёт',
            icon: FilePlus2,
            run: () => actions.createInvoice(whole),
          },
        whole && {
          id: 'edit',
          label: 'Изменить клиента',
          icon: Pencil,
          run: () => actions.editClient(whole),
        },
        client.phone && {
          id: 'call',
          label: 'Позвонить',
          icon: Phone,
          run: () => window.location.assign(telHref(client.phone)),
        },
        client.phone && {
          id: 'copy',
          label: 'Скопировать телефон',
          icon: Copy,
          run: () => void copy(client.phone),
        },
        !inCard && {
          id: 'page',
          label: 'Открыть страницу клиента',
          icon: Maximize2,
          run: () => void navigate(`/clients/${client.id}`),
        },
      ),
    }
  }
}
