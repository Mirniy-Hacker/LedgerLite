import { Button, toast } from '@heroui/react'
import { type FormEvent, useState } from 'react'
import { ApiError } from '@/api/http'
import { useAddPayment } from '@/api/queries'
import type { Invoice, PaymentMethod } from '@/api/types'
import { Money } from '@/components/bits'
import { Choice, Field, FormError, SubmitButton, useFormErrors } from '@/components/fields'
import { QuickPick } from '@/components/Quick'
import { todayIso } from '@/lib/dates'
import { METHODS } from '@/lib/labels'
import { formatMoney, fromMinor, parseAmount, toInput, toMinor } from '@/lib/money'
import { uuid } from '@/lib/uuid'

export function PaymentForm({ invoice, onDone }: { invoice: Invoice; onDone: () => void }) {
  const balance = toMinor(invoice.balance)
  const half = fromMinor((balance + 1n) / 2n)
  // One key per opened form: a double tap or a retry after a lost connection
  // reaches the server as the same operation.
  const [key] = useState(uuid)
  const [amount, setAmount] = useState(toInput(invoice.balance))
  const [paidOn, setPaidOn] = useState(todayIso)
  const [method, setMethod] = useState<PaymentMethod>('transfer')
  const [note, setNote] = useState('')
  const [similar, setSimilar] = useState('')
  const errors = useFormErrors()
  const payment = useAddPayment(invoice.id)

  const parsed = parseAmount(amount)
  const rest = parsed ? balance - toMinor(parsed) : null

  function edit<T>(field: string, set: (value: T) => void) {
    return (value: T) => {
      set(value)
      errors.clear(field)
      setSimilar('')
    }
  }

  function submit(allowSimilar: boolean) {
    const invalid = errors.set({
      amount: !parsed
        ? 'Введите сумму больше нуля, например 1500,50'
        : rest! < 0n && `Больше остатка: ${formatMoney(invoice.balance)}`,
      paid_on: !paidOn ? 'Укажите дату' : paidOn > todayIso() && 'Дата ещё не наступила',
    })
    if (invalid || !parsed || payment.isPending || payment.isSuccess) return
    setSimilar('')
    payment.mutate(
      {
        amount: parsed,
        paid_on: paidOn,
        method,
        note: note.trim(),
        idempotency_key: key,
        allow_similar: allowSimilar,
      },
      {
        onSuccess: (updated) => {
          toast.success(`Оплата ${formatMoney(parsed)} внесена`, {
            description:
              updated.status === 'paid'
                ? `Счёт № ${updated.number} оплачен полностью`
                : `Остаток по счёту: ${formatMoney(updated.balance)}`,
          })
          onDone()
        },
        onError: (error) => {
          if (error instanceof ApiError && error.code === 'similar_payment') {
            setSimilar(error.message)
          } else {
            errors.fromServer(error, ['amount', 'paid_on', 'note'])
          }
        },
      },
    )
  }

  return (
    <form
      ref={errors.form}
      noValidate
      className="grid grid-cols-1 gap-4"
      onSubmit={(event: FormEvent) => {
        event.preventDefault()
        submit(false)
      }}
    >
      <div className="bg-surface-secondary flex items-start justify-between gap-4 rounded-xl px-3.5 py-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{invoice.client.name}</p>
          <p className="text-muted truncate text-sm">
            № {invoice.number} · {invoice.title}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-muted text-sm">Остаток</p>
          <Money value={invoice.balance} className="font-semibold" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        <Field
          label="Сумма оплаты"
          value={amount}
          onChange={edit('amount', setAmount)}
          error={errors.fields.amount}
          inputMode="decimal"
          inputClassName="text-lg! font-semibold tabular-nums"
          required
          hint={
            rest === null || rest < 0n
              ? undefined
              : rest === 0n
                ? 'Счёт будет оплачен полностью'
                : `После оплаты останется ${formatMoney(fromMinor(rest))}`
          }
        />
        <QuickPick
          options={[
            {
              label: 'Весь остаток',
              isActive: parsed !== null && rest === 0n,
              onPick: () => edit('amount', setAmount)(toInput(invoice.balance)),
            },
            {
              label: 'Половина',
              isActive: parsed === half && rest !== 0n,
              onPick: () => edit('amount', setAmount)(toInput(half)),
            },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Дата"
          type="date"
          value={paidOn}
          max={todayIso()}
          onChange={edit('paid_on', setPaidOn)}
          error={errors.fields.paid_on}
          required
        />
        <Choice
          label="Способ"
          value={method}
          onChange={(value) => value && setMethod(value)}
          options={METHODS}
        />
      </div>
      <Field
        label="Комментарий"
        value={note}
        onChange={setNote}
        error={errors.fields.note}
        maxLength={500}
        placeholder="Необязательно"
      />

      {similar ? (
        <div role="alert" className="bg-warning-tone-soft text-warning-tone rounded-xl px-3.5 py-3">
          <p className="text-sm">{similar}</p>
          <Button className="mt-3" size="sm" variant="outline" onPress={() => submit(true)}>
            Да, внести ещё одну
          </Button>
        </div>
      ) : null}
      <FormError>{errors.general}</FormError>
      <SubmitButton request={payment}>Внести оплату</SubmitButton>
    </form>
  )
}
