import { useManagers, useSession } from '@/api/queries'
import type { Filter } from '@/components/Toolbar'
import { useManagerParam } from './hooks'

/** Only the owner has more than one manager to choose from. */
export function useManagerFilter(): { manager: number | null; filters: Filter[] } {
  const isOwner = useSession().data?.user?.role === 'owner'
  const managers = useManagers(isOwner)
  const [manager, setManager] = useManagerParam()
  if (!isOwner) return { manager: null, filters: [] }
  return {
    manager,
    filters: [
      {
        id: 'manager',
        label: 'Менеджер',
        value: manager ? String(manager) : '',
        onChange: (value) => setManager(Number(value) || null),
        options: [
          { id: '', label: 'Все менеджеры' },
          ...(managers.data ?? []).map((item) => ({ id: String(item.id), label: item.name })),
        ],
      },
    ],
  }
}
