import { Checkbox, toast } from '@heroui/react'
import { useState } from 'react'
import { useManagers, useSaveInvoice, useSession } from '@/api/queries'
import type { Client, InvoiceDetail } from '@/api/types'
import { Choice, Field, FormError, SubmitButton, useFormErrors } from '@/components/fields'
import { QuickPick } from '@/components/Quick'
import { addDays, todayIso } from '@/lib/dates'
import { formatMoney, parseAmount, toInput, toMinor } from '@/lib/money'
import { uuid } from '@/lib/uuid'
import { ClientPicker } from './ClientPicker'

const TERMS = [7, 14, 30]
const BY_CLIENT = 0
const FIELDS = ['client', 'manager', 'title', 'amount', 'issued_on', 'due_on']

export function InvoiceForm({
  invoice,
  client: presetClient,
  onDone,
}: {
  invoice?: InvoiceDetail
  client?: Client
  onDone: (saved: InvoiceDetail) => void
}) {
  const isOwner = useSession().data?.user?.role === 'owner'
  const managers = useManagers(isOwner && !invoice)
  const [client, setClient] = useState<Client | null>(presetClient ?? null)
  // Set only by an explicit choice; otherwise the manager simply follows the client.
  const [manager, setManager] = useState<number | null>(null)
  const [key] = useState(uuid)
  const [title, setTitle] = useState(invoice?.title ?? '')
  const [amount, setAmount] = useState(invoice ? toInput(invoice.amount) : '')
  const [issuedOn, setIssuedOn] = useState(invoice?.issued_on ?? todayIso())
  const [dueOn, setDueOn] = useState(invoice?.due_on ?? addDays(todayIso(), 14))
  const [sent, setSent] = useState(false)
  const errors = useFormErrors()
  const save = useSaveInvoice(invoice?.id)

  function edit<T>(field: string, set: (value: T) => void) {
    return (value: T) => {
      set(value)
      errors.clear(field)
    }
  }

  function submit() {
    const parsed = parseAmount(amount)
    const invalid = errors.set({
      client: !invoice && !client && 'Выберите клиента',
      title: !title.trim() && 'Укажите, за что счёт',
      amount: !parsed
        ? 'Введите сумму больше нуля, например 12 500'
        : !!invoice &&
          toMinor(parsed) < toMinor(invoice.paid_amount) &&
          `Уже оплачено ${formatMoney(invoice.paid_amount)}, сумма не может быть меньше`,
      issued_on: !issuedOn && 'Укажите дату',
      due_on: !dueOn ? 'Укажите срок' : dueOn < issuedOn && 'Раньше даты счёта',
    })
    if (invalid || !parsed || save.isPending) return
    const common = { title: title.trim(), amount: parsed, issued_on: issuedOn, due_on: dueOn }
    // Only what was changed here, so a colleague's simultaneous edit survives.
    const changes = Object.fromEntries(
      Object.entries(common).filter(
        ([name, value]) => value !== invoice?.[name as keyof typeof common],
      ),
    )
    if (invoice && !Object.keys(changes).length) return onDone(invoice)
    save.mutate(
      invoice
        ? changes
        : {
            ...common,
            client: client!.id,
            sent,
            idempotency_key: key,
            ...(isOwner && manager && { manager }),
          },
      {
        onSuccess: (saved) => {
          toast.success(invoice ? 'Счёт обновлён' : `Счёт № ${saved.number} создан`)
          onDone(saved)
        },
        onError: (error) => errors.fromServer(error, FIELDS),
      },
    )
  }

  return (
    <form
      ref={errors.form}
      noValidate
      className="grid grid-cols-1 gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      {invoice ? null : (
        <>
          {isOwner ? (
            <Choice
              label="Ответственный менеджер"
              value={manager ?? client?.manager.id ?? BY_CLIENT}
              onChange={(value) => {
                edit('manager', setManager)(value || null)
                // Clients belong to one manager; keep the pair consistent.
                if (value && client && client.manager.id !== value) setClient(null)
              }}
              options={[
                { id: BY_CLIENT, label: 'Любой, определится по клиенту' },
                ...(managers.data ?? [])
                  .filter((item) => item.is_active || item.id === client?.manager.id)
                  .map((item) => ({ id: item.id, label: item.name })),
              ]}
              error={errors.fields.manager}
            />
          ) : null}
          <ClientPicker
            value={client}
            manager={manager}
            error={errors.fields.client}
            onChange={edit('client', setClient)}
          />
        </>
      )}
      <Field
        label="За что счёт"
        value={title}
        onChange={edit('title', setTitle)}
        error={errors.fields.title}
        maxLength={200}
        placeholder="Например, поддержка сайта за январь"
        required
      />
      <Field
        label="Сумма"
        value={amount}
        onChange={edit('amount', setAmount)}
        error={errors.fields.amount}
        inputMode="decimal"
        inputClassName="text-lg! font-semibold tabular-nums"
        placeholder="0,00"
        required
      />
      <div className="grid grid-cols-1 gap-2.5">
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Дата счёта"
            type="date"
            value={issuedOn}
            onChange={edit('issued_on', setIssuedOn)}
            error={errors.fields.issued_on}
            required
          />
          <Field
            label="Оплатить до"
            type="date"
            value={dueOn}
            min={issuedOn}
            onChange={edit('due_on', setDueOn)}
            error={errors.fields.due_on}
            required
          />
        </div>
        <QuickPick
          options={TERMS.map((term) => ({
            label: `${term} дней`,
            isActive: !!issuedOn && dueOn === addDays(issuedOn, term),
            onPick: () => issuedOn && edit('due_on', setDueOn)(addDays(issuedOn, term)),
          }))}
        />
      </div>
      {invoice ? null : (
        <Checkbox isSelected={sent} onChange={setSent} className="min-h-11">
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            Счёт уже у клиента, ждём оплаты
          </Checkbox.Content>
        </Checkbox>
      )}
      <FormError>{errors.general}</FormError>
      <SubmitButton isPending={save.isPending}>
        {invoice ? 'Сохранить' : 'Создать счёт'}
      </SubmitButton>
    </form>
  )
}
