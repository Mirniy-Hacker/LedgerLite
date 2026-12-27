import { useManagers, useSession } from '@/api/queries'
import type { Filter } from '@/components/Toolbar'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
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
        label: t(common.manager),
        value: manager ? String(manager) : '',
        onChange: (value) => setManager(Number(value) || null),
        options: [
          { id: '', label: t(common.allManagers) },
          ...(managers.data ?? []).map((item) => ({ id: String(item.id), label: item.name })),
        ],
      },
    ],
  }
}
