import { Button, Dropdown, Label, toast } from '@heroui/react'
import { Ban, EllipsisVertical, HandCoins, Pencil, RotateCcw, Send, Undo2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '@/api/http'
import {
  useCancelRefund,
  useInvoice,
  useSession,
  useSetStatus,
  useVoidPayment,
} from '@/api/queries'
import type { InvoiceDetail, InvoiceEvent, Payment } from '@/api/types'
import { BackLink } from '@/components/BackLink'
import {
  cx,
  DueLabel,
  EmptyNote,
  LoadError,
  Money,
  Panel,
  RowsSkeleton,
  StatusChip,
} from '@/components/bits'
import { FormSheet } from '@/components/FormSheet'
import { useActions } from '@/features/actions'
import { ReasonForm } from '@/features/ReasonForm'
import { formatDate, formatMoment, plural } from '@/lib/dates'
import { EVENTS, methodLabel, STATUS } from '@/lib/labels'
import { formatMoney, percent } from '@/lib/money'
import { NotFoundPage } from './NotFoundPage'

const showError = (error: unknown) =>
  toast.danger(error instanceof Error ? error.message : 'Не получилось. Повторите попытку.')

function Summary({ invoice }: { invoice: InvoiceDetail }) {
  const isOwner = useSession().data?.user?.role === 'owner'
  const { pay, editInvoice } = useActions()
  const [isRefunding, setRefunding] = useState(false)
  const setStatus = useSetStatus(invoice.id)
  const cancelRefund = useCancelRefund(invoice.id)

  const isRefunded = invoice.status === 'refunded'
  const isPaid = invoice.status === 'paid'
  const hasPayments = invoice.status === 'partial' || isPaid
  const share = percent(invoice.paid_amount, invoice.amount)

  const menu = [
    !isRefunded && {
      id: 'edit',
      label: 'Изменить счёт',
      icon: Pencil,
      run: () => editInvoice(invoice),
    },
    invoice.status === 'awaiting' && {
      id: 'issued',
      label: 'Вернуть в «Выставлен»',
      icon: Undo2,
      run: () => setStatus.mutate({ status: 'issued' }, { onError: showError }),
    },
    isOwner &&
      hasPayments && {
        id: 'refund',
        label: 'Оформить возврат',
        icon: RotateCcw,
        run: () => setRefunding(true),
      },
    isOwner &&
      isRefunded && {
        id: 'cancel',
        label: 'Отменить возврат',
        icon: Undo2,
        run: () =>
          cancelRefund.mutate(
            {},
            { onSuccess: () => toast.success('Возврат отменён'), onError: showError },
          ),
      },
  ].filter((item) => !!item)

  return (
    <Panel className="p-5 md:p-7">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="text-muted text-sm">Счёт № {invoice.number}</span>
            <StatusChip status={invoice.status} />
          </div>
          <h1 className="mt-2 text-xl font-semibold tracking-tight md:text-2xl">{invoice.title}</h1>
          <Link
            to={`/clients/${invoice.client.id}`}
            className="text-accent mt-1 inline-block py-1 font-medium underline-offset-4 hover:underline"
          >
            {invoice.client.name}
          </Link>
        </div>
        {menu.length ? (
          <Dropdown>
            <Button
              isIconOnly
              variant="ghost"
              aria-label="Действия со счётом"
              className="-mt-1.5 -mr-2"
            >
              <EllipsisVertical className="size-5" />
            </Button>
            <Dropdown.Popover placement="bottom end">
              <Dropdown.Menu
                aria-label="Действия со счётом"
                onAction={(key) => menu.find((item) => item.id === key)?.run()}
              >
                {menu.map(({ id, label, icon: Icon }) => (
                  <Dropdown.Item key={id} id={id} textValue={label}>
                    <Icon className="size-4" />
                    <Label>{label}</Label>
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
        ) : null}
      </div>

      <div className="mt-6 lg:flex lg:items-end lg:justify-between lg:gap-8">
        <div className="min-w-0 flex-1">
          <p className="text-muted text-sm">
            {isRefunded
              ? 'Возврат оформлен на'
              : isPaid
                ? 'Оплачено полностью'
                : 'Осталось получить'}
          </p>
          <Money
            value={isRefunded || isPaid ? invoice.paid_amount : invoice.balance}
            className="mt-1 block text-[clamp(1.75rem,9vw,2.25rem)] leading-none proportional-nums font-semibold tracking-tight"
          />
          <div
            role="progressbar"
            aria-label="Оплачено"
            aria-valuenow={Math.round(share)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="bg-surface-tertiary mt-5 h-2 overflow-hidden rounded-full"
          >
            <motion.div
              className={cx('h-full rounded-full', isRefunded ? 'bg-refund-tone' : 'bg-accent')}
              initial={{ width: 0 }}
              animate={{ width: `${share}%` }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <p className="text-muted mt-2 flex flex-wrap justify-between gap-x-4 text-sm">
            <span>
              Оплачено <Money value={invoice.paid_amount} className="text-foreground font-medium" />
            </span>
            <span>
              из <Money value={invoice.amount} />
            </span>
          </p>
        </div>
        <dl className="border-separator mt-5 grid grid-cols-2 gap-4 border-t pt-4 text-sm lg:mt-0 lg:w-64 lg:shrink-0 lg:border-t-0 lg:pt-0">
          <div>
            <dt className="text-muted">Выставлен</dt>
            <dd className="mt-0.5 font-medium">{formatDate(invoice.issued_on)}</dd>
          </div>
          <div>
            <dt className="text-muted">Оплатить до</dt>
            <dd className="mt-0.5 font-medium">{formatDate(invoice.due_on)}</dd>
          </div>
          {invoice.days_overdue > 0 ? (
            <div className="col-span-2">
              <DueLabel invoice={invoice} />
            </div>
          ) : null}
          {isOwner ? (
            <div className="col-span-2">
              <dt className="text-muted">Ответственный</dt>
              <dd className="mt-0.5 font-medium">{invoice.manager.name}</dd>
            </div>
          ) : null}
        </dl>
      </div>

      {isPaid || isRefunded ? null : (
        <div className="mt-6 grid gap-2.5 md:flex">
          <Button size="lg" className="w-full md:w-auto" onPress={() => pay(invoice)}>
            <HandCoins className="size-5" />
            Внести оплату
          </Button>
          {invoice.status === 'issued' ? (
            <Button
              size="lg"
              variant="secondary"
              className="w-full md:w-auto"
              isPending={setStatus.isPending}
              onPress={() => setStatus.mutate({ status: 'awaiting' }, { onError: showError })}
            >
              <Send className="size-4" />
              Счёт отправлен, ждём оплаты
            </Button>
          ) : null}
        </div>
      )}

      <FormSheet isOpen={isRefunding} onOpenChange={setRefunding} title="Оформить возврат">
        <ReasonForm
          placeholder="Например, клиент отказался от услуги"
          submitLabel={`Оформить возврат на ${formatMoney(invoice.paid_amount)}`}
          isPending={setStatus.isPending}
          onSubmit={(comment, onError) =>
            setStatus.mutate(
              { status: 'refunded', comment },
              {
                onSuccess: () => {
                  setRefunding(false)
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
      </FormSheet>
    </Panel>
  )
}

function Payments({ invoice }: { invoice: InvoiceDetail }) {
  const [voiding, setVoiding] = useState<Payment | null>(null)
  const [isOpen, setOpen] = useState(false)
  const voidPayment = useVoidPayment()
  const active = invoice.payments.filter((payment) => !payment.voided_at)

  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">
        Оплаты
        {active.length ? (
          <span className="text-muted ml-2 text-sm font-normal">
            {plural(active.length, 'платёж', 'платежа', 'платежей')}
          </span>
        ) : null}
      </h2>
      <Panel>
        {invoice.payments.length ? (
          <ul className="divide-separator divide-y">
            {invoice.payments.map((payment) => (
              <motion.li
                key={payment.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-3 py-3 pr-2 pl-4 md:pl-5"
              >
                <div className="min-w-0 flex-1 py-0.5">
                  <Money
                    value={payment.amount}
                    className={cx('font-semibold', payment.voided_at && 'text-muted line-through')}
                  />
                  <p className="text-muted text-sm">
                    {formatDate(payment.paid_on)} · {methodLabel(payment.method)} ·{' '}
                    {payment.created_by}
                  </p>
                  {payment.note ? <p className="mt-0.5 text-sm">{payment.note}</p> : null}
                  {payment.voided_at ? (
                    <p className="text-danger-tone mt-0.5 text-sm">
                      Аннулирована: {payment.void_reason} ({payment.voided_by})
                    </p>
                  ) : null}
                </div>
                {payment.voided_at || invoice.status === 'refunded' ? null : (
                  <Button
                    isIconOnly
                    variant="ghost"
                    className="text-muted"
                    aria-label={`Аннулировать оплату ${formatMoney(payment.amount)}`}
                    onPress={() => {
                      setVoiding(payment)
                      setOpen(true)
                    }}
                  >
                    <Ban className="size-4.5" strokeWidth={1.8} />
                  </Button>
                )}
              </motion.li>
            ))}
          </ul>
        ) : (
          <EmptyNote icon={HandCoins} title="Оплат ещё не было">
            Можно вносить частями: остаток и статус пересчитаются сами.
          </EmptyNote>
        )}
      </Panel>
      <FormSheet isOpen={isOpen} onOpenChange={setOpen} title="Аннулировать оплату">
        {voiding ? (
          <ReasonForm
            placeholder="Например, внесена дважды"
            submitLabel="Аннулировать"
            isPending={voidPayment.isPending}
            onSubmit={(reason, onError) =>
              voidPayment.mutate(
                { id: voiding.id, reason },
                {
                  onSuccess: () => {
                    setOpen(false)
                    toast.success('Оплата аннулирована', { description: 'Остаток пересчитан' })
                  },
                  onError,
                },
              )
            }
          >
            Оплата {formatMoney(voiding.amount)} от {formatDate(voiding.paid_on)} перестанет
            учитываться, но останется в истории с пометкой.
          </ReasonForm>
        ) : null}
      </FormSheet>
    </section>
  )
}

function eventDetails(event: InvoiceEvent) {
  const parts = []
  if (event.amount) parts.push(formatMoney(event.amount))
  if (event.from_status && event.from_status !== event.to_status) {
    parts.push(`${STATUS[event.from_status].label} → ${STATUS[event.to_status].label}`)
  }
  return parts.join(' · ')
}

function History({ events }: { events: InvoiceEvent[] }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">История</h2>
      <Panel className="px-4 py-4 md:px-5">
        <ol className="border-border ml-1 grid gap-4 border-l pl-5">
          {events.map((event) => {
            const details = eventDetails(event)
            return (
              <li key={event.id} className="relative">
                <span
                  aria-hidden
                  className="bg-surface border-accent absolute top-1.5 -left-[1.5625rem] size-2.5 rounded-full border-2"
                />
                <p className="text-sm font-medium">{EVENTS[event.kind]}</p>
                {details ? <p className="text-sm">{details}</p> : null}
                {event.comment ? (
                  <p className="text-neutral-tone text-sm">{event.comment}</p>
                ) : null}
                <p className="text-muted mt-0.5 text-[0.8125rem]">
                  {formatMoment(event.created_at)}, {event.actor}
                </p>
              </li>
            )
          })}
        </ol>
      </Panel>
    </section>
  )
}

export function InvoicePage() {
  const invoice = useInvoice(Number(useParams().id))

  if (invoice.error instanceof ApiError && invoice.error.status === 404) return <NotFoundPage />
  if (invoice.isError && !invoice.data) {
    return <LoadError error={invoice.error} retry={() => invoice.refetch()} />
  }

  return (
    <>
      <BackLink fallback="/invoices">Назад</BackLink>
      {invoice.data ? (
        <>
          <Summary invoice={invoice.data} />
          <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <Payments invoice={invoice.data} />
            <History events={invoice.data.events} />
          </div>
        </>
      ) : (
        <Panel>
          <RowsSkeleton />
        </Panel>
      )}
    </>
  )
}
