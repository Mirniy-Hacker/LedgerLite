import { type ReactNode, useState } from 'react'
import { Field, FormError, SubmitButton, useFormErrors } from '@/components/fields'

/** Corrections that change money always leave a written reason in the history. */
export function ReasonForm({
  children,
  placeholder,
  submitLabel,
  isPending,
  onSubmit,
}: {
  children: ReactNode
  placeholder: string
  submitLabel: string
  isPending: boolean
  onSubmit: (reason: string, onError: (error: unknown) => void) => void
}) {
  const [reason, setReason] = useState('')
  const errors = useFormErrors()
  return (
    <form
      ref={errors.form}
      noValidate
      className="grid grid-cols-1 gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (errors.set({ reason: !reason.trim() && 'Укажите причину' }) || isPending) return
        onSubmit(reason.trim(), (error) => errors.fromServer(error, []))
      }}
    >
      <div className="text-neutral-tone text-sm leading-relaxed">{children}</div>
      <Field
        label="Причина"
        value={reason}
        onChange={(value) => {
          setReason(value)
          errors.clear('reason')
        }}
        error={errors.fields.reason}
        placeholder={placeholder}
        maxLength={500}
        multiline
        required
      />
      <FormError>{errors.general}</FormError>
      <SubmitButton isPending={isPending}>{submitLabel}</SubmitButton>
    </form>
  )
}
