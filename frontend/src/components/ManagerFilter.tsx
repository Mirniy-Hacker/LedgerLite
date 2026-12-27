import { useManagers, useSession } from '@/api/queries'
import { Choice } from './fields'

const ALL = 0

/** Only the owner has more than one manager to choose from. */
export function ManagerFilter({
  value,
  onChange,
  className,
}: {
  value: number | null
  onChange: (value: number | null) => void
  className?: string
}) {
  const isOwner = useSession().data?.user?.role === 'owner'
  const managers = useManagers(isOwner)
  if (!isOwner) return null
  return (
    <Choice
      label="Менеджер"
      hideLabel
      className={className}
      value={value ?? ALL}
      onChange={(next) => onChange(next || null)}
      options={[
        { id: ALL, label: 'Все менеджеры' },
        ...(managers.data ?? []).map((item) => ({ id: item.id, label: item.name })),
      ]}
    />
  )
}
