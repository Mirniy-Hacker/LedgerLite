import { type ReactNode, useState } from 'react'
import { Field, FormError, SubmitButton, useFormErrors } from '@/components/fields'
import { t } from '@/i18n'
import { forms } from '@/i18n/messages/forms'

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
  const [isSent, setSent] = useState(false)
  const errors = useFormErrors()
  return (
    <form
      ref={errors.form}
      noValidate
      className="grid grid-cols-1 gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (errors.set({ reason: !reason.trim() && t(forms.enterReason) }) || isSent) return
        setSent(true)
        onSubmit(reason.trim(), (error) => {
          setSent(false)
          errors.fromServer(error, [])
        })
      }}
    >
      <div className="text-neutral-tone text-sm leading-relaxed">{children}</div>
      <Field
        label={t(forms.reason)}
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
      <SubmitButton
        request={{ isPending, isSuccess: isSent && !isPending, isError: !!errors.general }}
      >
        {submitLabel}
      </SubmitButton>
    </form>
  )
}
