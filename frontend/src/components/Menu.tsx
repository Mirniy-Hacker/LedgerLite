import { Button, Dropdown, Label } from '@heroui/react'
import { EllipsisVertical, type LucideIcon } from 'lucide-react'
import { createContext, type MouseEvent, type ReactNode, use, useCallback, useState } from 'react'
import { t } from '@/i18n'
import { shell } from '@/i18n/messages/shell'

export interface MenuEntry {
  id: string
  label: string
  icon: LucideIcon
  run: () => void
  danger?: boolean
}

export const entries = (...items: (MenuEntry | false | null | undefined | '')[]) =>
  items.filter((item): item is MenuEntry => !!item)

function MenuPopover({
  label,
  items,
  placement,
}: {
  label: string
  items: MenuEntry[]
  placement: 'bottom end' | 'bottom start'
}) {
  return (
    <Dropdown.Popover placement={placement}>
      <Dropdown.Menu
        aria-label={label}
        onAction={(key) => items.find((item) => item.id === key)?.run()}
      >
        {items.map(({ id, label: text, icon: Icon, danger }) => (
          <Dropdown.Item
            key={id}
            id={id}
            textValue={text}
            variant={danger ? 'danger' : 'default'}
          >
            <Icon aria-hidden />
            <Label>{text}</Label>
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown.Popover>
  )
}

/** The ⋮ button. The same entries open with a right click on the row. */
export function MoreMenu({
  label,
  items,
  className,
}: {
  label: string
  items: MenuEntry[]
  className?: string
}) {
  return (
    <Dropdown>
      <Button isIconOnly size="sm" variant="ghost" aria-label={label} className={className}>
        <EllipsisVertical className="text-muted" />
      </Button>
      <MenuPopover label={label} items={items} placement="bottom end" />
    </Dropdown>
  )
}

type OpenContextMenu = (event: MouseEvent, label: string, items: MenuEntry[]) => void

const ContextMenuContext = createContext<OpenContextMenu>(() => {})
export const useContextMenu = () => use(ContextMenuContext)

/** One menu for the whole app, opened at the pointer. Shift + right click stays native. */
export function ContextMenuProvider({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState({ label: '', items: [] as MenuEntry[], x: 0, y: 0 })
  const [isOpen, setOpen] = useState(false)

  const open = useCallback<OpenContextMenu>((event, label, items) => {
    // Clicks inside a menu or a dialog opened from the row bubble here through React.
    if (event.shiftKey || !event.currentTarget.contains(event.target as Node)) return
    event.preventDefault()
    // The keyboard's menu key reports no pointer position: open under the row instead.
    const box = event.currentTarget.getBoundingClientRect()
    const byPointer = event.clientX > 0 || event.clientY > 0
    setMenu({
      label,
      items,
      x: byPointer ? event.clientX : box.left + 24,
      y: byPointer ? event.clientY : box.bottom - 8,
    })
    setOpen(true)
  }, [])

  return (
    <ContextMenuContext value={open}>
      {children}
      <Dropdown isOpen={isOpen} onOpenChange={setOpen}>
        <Button
          excludeFromTabOrder
          aria-hidden
          aria-label={menu.label || t(shell.menu)}
          className="pointer-events-none fixed size-px min-h-0! min-w-0! p-0 opacity-0"
          style={{ left: menu.x, top: menu.y }}
        />
        <MenuPopover label={menu.label || t(shell.menu)} items={menu.items} placement="bottom start" />
      </Dropdown>
    </ContextMenuContext>
  )
}
