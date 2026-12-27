import { toast } from '@heroui/react'
import { useState } from 'react'
import { useManagers, useSaveClient, useSession } from '@/api/queries'
import type { Client } from '@/api/types'
import { Choice, Field, FormError, SubmitButton, useFormErrors } from '@/components/fields'
import { t } from '@/i18n'
import { clients as texts } from '@/i18n/messages/clients'
import { common } from '@/i18n/messages/common'

const FIELDS = ['name', 'contact_person', 'phone', 'email', 'note', 'manager']

export function ClientForm({
  client,
  onDone,
}: {
  client?: Client
  onDone: (saved: Client) => void
}) {
  const isOwner = useSession().data?.user?.role === 'owner'
  const managers = useManagers(isOwner)
  const [form, setForm] = useState({
    name: client?.name ?? '',
    contact_person: client?.contact_person ?? '',
    phone: client?.phone ?? '',
    email: client?.email ?? '',
    note: client?.note ?? '',
  })
  const [manager, setManager] = useState<number | null>(client?.manager.id ?? null)
  const errors = useFormErrors()
  const save = useSaveClient(client?.id)

  const bind = (name: keyof typeof form) => ({
    value: form[name],
    error: errors.fields[name],
    onChange: (value: string) => {
      setForm((previous) => ({ ...previous, [name]: value }))
      errors.clear(name)
    },
  })

  function submit() {
    const invalid = errors.set({
      name: !form.name.trim() && t(texts.enterName),
      manager: isOwner && !manager && t(texts.selectResponsible),
    })
    if (invalid || save.isPending || save.isSuccess) return
    // Only what was changed here, so a colleague's simultaneous edit survives.
    const changes = Object.fromEntries(
      Object.entries(form).filter(([name, value]) => value !== client?.[name as keyof typeof form]),
    )
    save.mutate(
      { ...changes, ...(isOwner && manager !== client?.manager.id && { manager: manager! }) },
      {
        onSuccess: (saved) => {
          toast.success(client ? t(texts.saved) : t(texts.added, { name: saved.name }))
          onDone(saved)
        },
        onError: (error) => errors.fromServer(error, FIELDS),
      },
    )
  }

  // A former manager stays visible as the current value but cannot be picked for others.
  const options = (managers.data ?? [])
    .filter((item) => item.is_active || item.id === client?.manager.id)
    .map((item) => ({ id: item.id, label: item.name }))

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
      <Field label={t(texts.name)} {...bind('name')} maxLength={200} required />
      <Field label={t(common.contactPerson)} {...bind('contact_person')} maxLength={200} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label={t(common.phone)}
          type="tel"
          {...bind('phone')}
          maxLength={40}
          placeholder="+380"
        />
        <Field label={t(common.email)} type="email" {...bind('email')} />
      </div>
      {isOwner ? (
        <div className="grid grid-cols-1 gap-1.5">
          <Choice
            label={t(texts.responsible)}
            value={manager}
            onChange={(value) => {
              setManager(value)
              errors.clear('manager')
            }}
            options={options}
            error={errors.fields.manager}
          />
          {client && manager !== client.manager.id ? (
            <p className="text-warning-tone text-sm">{t(texts.managerChangeNote)}</p>
          ) : null}
        </div>
      ) : null}
      <Field
        label={t(common.note)}
        {...bind('note')}
        maxLength={2000}
        multiline
        placeholder={t(texts.notePlaceholder)}
      />
      <FormError>{errors.general}</FormError>
      <SubmitButton request={save}>{t(client ? common.save : texts.add)}</SubmitButton>
    </form>
  )
}
