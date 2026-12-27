import { Checkbox, toast } from '@heroui/react'
import { useState } from 'react'
import { useManagers, useSaveInvoice, useSession } from '@/api/queries'
import type { Client, Invoice } from '@/api/types'
import { Choice, Field, FormError, SubmitButton, useFormErrors } from '@/components/fields'
import { QuickPick } from '@/components/Quick'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { forms } from '@/i18n/messages/forms'
import { addDays, days, todayIso } from '@/lib/dates'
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
  invoice?: Invoice
  client?: Client
  onDone: (saved: Invoice) => void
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
      client: !invoice && !client && t(forms.selectClient),
      title: !title.trim() && t(forms.enterInvoiceFor),
      amount: !parsed
        ? t(forms.invalidInvoiceAmount)
        : !!invoice &&
          toMinor(parsed) < toMinor(invoice.paid_amount) &&
          t(forms.belowPaid, { amount: formatMoney(invoice.paid_amount) }),
      issued_on: !issuedOn && t(forms.enterDate),
      due_on: !dueOn ? t(forms.enterDueDate) : dueOn < issuedOn && t(forms.beforeInvoiceDate),
    })
    if (invalid || !parsed || save.isPending || save.isSuccess) return
    const values = { title: title.trim(), amount: parsed, issued_on: issuedOn, due_on: dueOn }
    // Only what was changed here, so a colleague's simultaneous edit survives.
    const changes = Object.fromEntries(
      Object.entries(values).filter(
        ([name, value]) => value !== invoice?.[name as keyof typeof values],
      ),
    )
    if (invoice && !Object.keys(changes).length) return onDone(invoice)
    save.mutate(
      invoice
        ? changes
        : {
            ...values,
            client: client!.id,
            sent,
            idempotency_key: key,
            ...(isOwner && manager && { manager }),
          },
      {
        onSuccess: (saved) => {
          toast.success(
            invoice ? t(forms.invoiceUpdated) : t(forms.invoiceCreated, { number: saved.number }),
          )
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
              label={t(forms.responsibleManager)}
              value={manager ?? client?.manager.id ?? BY_CLIENT}
              onChange={(value) => {
                edit('manager', setManager)(value || null)
                // Clients belong to one manager; keep the pair consistent.
                if (value && client && client.manager.id !== value) setClient(null)
              }}
              options={[
                { id: BY_CLIENT, label: t(forms.managerByClient) },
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
        label={t(forms.invoiceFor)}
        value={title}
        onChange={edit('title', setTitle)}
        error={errors.fields.title}
        maxLength={200}
        placeholder={t(forms.invoiceForExample)}
        required
      />
      <Field
        label={t(common.amount)}
        value={amount}
        onChange={edit('amount', setAmount)}
        error={errors.fields.amount}
        inputMode="decimal"
        inputClassName="text-lg! font-semibold tabular-nums"
        placeholder={t(forms.amountExample)}
        required
      />
      <div className="grid grid-cols-1 gap-2.5">
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t(forms.invoiceDate)}
            type="date"
            value={issuedOn}
            onChange={edit('issued_on', setIssuedOn)}
            error={errors.fields.issued_on}
            required
          />
          <Field
            label={t(common.payBy)}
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
            label: days(term),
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
            {t(forms.alreadySent)}
          </Checkbox.Content>
        </Checkbox>
      )}
      <FormError>{errors.general}</FormError>
      <SubmitButton request={save}>{t(invoice ? common.save : forms.createInvoice)}</SubmitButton>
    </form>
  )
}
