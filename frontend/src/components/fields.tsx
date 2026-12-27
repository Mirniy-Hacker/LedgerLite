import { Button, FieldError, Input, Label, ListBox, Select, Spinner, TextArea, TextField } from '@heroui/react'
import { Check, CircleAlert } from 'lucide-react'
import { motion } from 'motion/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { ApiError } from '@/api/http'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { shell } from '@/i18n/messages/shell'

interface FieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  hint?: ReactNode
  type?: 'text' | 'email' | 'tel' | 'date' | 'password'
  inputMode?: 'text' | 'decimal'
  placeholder?: string
  autoComplete?: string
  autoCapitalize?: 'none'
  autoFocus?: boolean
  maxLength?: number
  max?: string
  min?: string
  multiline?: boolean
  required?: boolean
  inputClassName?: string
}

export function Field({
  label,
  value,
  onChange,
  error,
  hint,
  type = 'text',
  multiline,
  required,
  inputClassName,
  ...input
}: FieldProps) {
  return (
    <TextField
      fullWidth
      type={type}
      value={value}
      onChange={onChange}
      isInvalid={!!error}
      isRequired={required}
      validationBehavior="aria"
    >
      <Label>{label}</Label>
      {multiline ? (
        <TextArea rows={3} maxLength={input.maxLength} placeholder={input.placeholder} />
      ) : (
        <Input className={inputClassName} {...input} autoComplete={input.autoComplete ?? 'off'} />
      )}
      {hint && !error ? <p className="text-muted text-sm">{hint}</p> : null}
      <FieldError>{error}</FieldError>
    </TextField>
  )
}

interface ChoiceProps<T extends string | number> {
  label: string
  value: T | null
  onChange: (value: T | null) => void
  options: { id: T; label: string }[]
  error?: string
  placeholder?: string
  /** Keeps the label for screen readers only, for filters next to a list. */
  hideLabel?: boolean
  isDisabled?: boolean
  className?: string
}

export function Choice<T extends string | number>({
  label,
  value,
  onChange,
  options,
  error,
  placeholder = t(common.select),
  hideLabel,
  isDisabled,
  className,
}: ChoiceProps<T>) {
  return (
    <Select
      fullWidth
      className={className}
      aria-label={hideLabel ? label : undefined}
      placeholder={placeholder}
      value={value}
      onChange={(key) => onChange(key as T | null)}
      isInvalid={!!error}
      isDisabled={isDisabled}
    >
      {hideLabel ? null : <Label>{label}</Label>}
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <FieldError>{error}</FieldError>
      <Select.Popover>
        <ListBox items={options}>
          {(option) => (
            <ListBox.Item id={option.id} textValue={option.label}>
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          )}
        </ListBox>
      </Select.Popover>
    </Select>
  )
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <div
      role="alert"
      className="bg-danger-tone-soft text-danger-tone flex gap-2 rounded-xl px-3.5 py-3 text-sm"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  )
}

/** Shows how the request goes: a spinner, a tick while the form closes, a shake on refusal. */
export function SubmitButton({
  request,
  children,
}: {
  request: { isPending: boolean; isSuccess: boolean; isError: boolean }
  children: ReactNode
}) {
  return (
    <motion.div
      animate={request.isError ? { x: [0, -5, 5, -3, 0] } : { x: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Button type="submit" size="lg" fullWidth isPending={request.isPending}>
        {request.isPending ? <Spinner size="sm" color="current" /> : null}
        {request.isSuccess ? (
          <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <Check aria-hidden />
          </motion.span>
        ) : null}
        {children}
      </Button>
    </motion.div>
  )
}

/** Field errors from local checks and from the server, shown the same way. */
export function useFormErrors() {
  const [fields, setFields] = useState<Record<string, string>>({})
  const [general, setGeneral] = useState('')
  const form = useRef<HTMLFormElement>(null)
  const [attempt, setAttempt] = useState(0)

  // On a small screen the wrong field may be scrolled away: bring it back.
  useEffect(() => {
    const target = form.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"], [data-invalid="true"] button, [role="alert"]',
    )
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'center' })
  }, [attempt])

  return {
    form,
    fields,
    general,
    set(next: Record<string, string | undefined | false>) {
      const found = Object.entries(next).filter((entry): entry is [string, string] => !!entry[1])
      setFields(Object.fromEntries(found))
      setGeneral('')
      if (found.length) setAttempt((count) => count + 1)
      return found.length > 0
    },
    clear(field: string) {
      if (fields[field]) setFields(({ [field]: _, ...rest }) => rest)
      if (general) setGeneral('')
    },
    /** `shown` lists the fields this form renders; anything else goes on top. */
    fromServer(error: unknown, shown: string[]) {
      setAttempt((count) => count + 1)
      if (!(error instanceof ApiError)) {
        setGeneral(t(shell.somethingWrong))
        return
      }
      setFields(error.fields)
      const hidden = Object.keys(error.fields).find((name) => !shown.includes(name))
      if (hidden) setGeneral(error.fields[hidden])
      else if (!Object.keys(error.fields).length) setGeneral(error.message)
      else setGeneral('')
    },
  }
}
