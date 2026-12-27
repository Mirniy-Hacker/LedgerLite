import { Button, Dropdown, Label } from '@heroui/react'
import { ChevronsUpDown, LogOut } from 'lucide-react'
import { useLogout, useSession } from '@/api/queries'

const ROLE = { owner: 'Владелец', manager: 'Менеджер' }

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

export function AccountMenu({ isCompact }: { isCompact?: boolean }) {
  const user = useSession().data!.user!
  const logout = useLogout()
  const badge = (
    <span className="bg-accent-soft text-accent-soft-foreground grid size-8 shrink-0 place-items-center rounded-lg text-xs font-semibold">
      {initials(user.name)}
    </span>
  )
  return (
    <Dropdown>
      {isCompact ? (
        <Button isIconOnly variant="ghost" aria-label={`Профиль: ${user.name}`}>
          {badge}
        </Button>
      ) : (
        <Button variant="ghost" className="h-12 w-full justify-start gap-2.5 px-1.5">
          {badge}
          <span className="min-w-0 flex-1 text-left">
            <span className="block truncate text-sm leading-tight font-medium">{user.name}</span>
            <span className="text-muted block text-xs font-normal">{ROLE[user.role]}</span>
          </span>
          <ChevronsUpDown className="text-muted" />
        </Button>
      )}
      <Dropdown.Popover placement={isCompact ? 'bottom end' : 'top start'}>
        <div className="border-separator border-b px-4 py-2.5">
          <p className="text-sm font-medium">{user.name}</p>
          <p className="text-muted text-xs">{ROLE[user.role]}</p>
        </div>
        <Dropdown.Menu aria-label="Профиль" onAction={() => logout.mutate()}>
          <Dropdown.Item id="logout" textValue="Выйти">
            <LogOut />
            <Label>Выйти</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}
