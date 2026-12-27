import { Button, Dropdown, Label } from '@heroui/react'
import { ChevronsUpDown, LogOut, Plus, ReceiptText, UserPlus, Users, Wallet } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useLogout, useSession } from '@/api/queries'
import type { User } from '@/api/types'
import { ActionsProvider, useActions } from '@/features/actions'
import { cx } from './bits'
import { Logo } from './Logo'

const NAV = [
  { to: '/debts', label: 'Долги', icon: Wallet },
  { to: '/invoices', label: 'Счета', icon: ReceiptText },
  { to: '/clients', label: 'Клиенты', icon: Users },
]

const ROLE = { owner: 'Владелец', manager: 'Менеджер' }

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

function NavItems({ layout }: { layout: 'bar' | 'side' }) {
  const isBar = layout === 'bar'
  return NAV.map(({ to, label, icon: Icon }) => (
    <NavLink
      key={to}
      to={to}
      className={({ isActive }) =>
        cx(
          'relative flex items-center font-medium transition-colors',
          isBar
            ? 'h-13 flex-1 flex-col justify-center gap-0.5 rounded-full text-xs'
            : 'h-11 gap-3 rounded-xl px-3 text-[0.9375rem]',
          isActive ? 'text-accent' : 'text-muted hover:text-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <motion.span
              layoutId={`nav-${layout}`}
              className={cx(
                'absolute inset-0',
                isBar ? 'bg-success-tone-soft rounded-full' : 'bg-surface shadow-surface rounded-xl',
              )}
              transition={{ type: 'spring', bounce: 0.15, duration: 0.45 }}
            />
          ) : null}
          <Icon className="relative size-5" strokeWidth={1.9} aria-hidden />
          <span className="relative">{label}</span>
        </>
      )}
    </NavLink>
  ))
}

function CreateMenu({ compact }: { compact?: boolean }) {
  const { createInvoice, createClient } = useActions()
  return (
    <Dropdown>
      {compact ? (
        <Button isIconOnly aria-label="Создать" className="size-14 rounded-full shadow-lg">
          <Plus className="size-6" />
        </Button>
      ) : (
        <Button fullWidth size="lg">
          <Plus className="size-5" />
          Создать
        </Button>
      )}
      <Dropdown.Popover placement={compact ? 'top end' : 'bottom start'}>
        <Dropdown.Menu
          aria-label="Создать"
          onAction={(key) => (key === 'invoice' ? createInvoice() : createClient())}
        >
          <Dropdown.Item id="invoice" textValue="Новый счёт">
            <ReceiptText className="size-4" />
            <Label>Новый счёт</Label>
          </Dropdown.Item>
          <Dropdown.Item id="client" textValue="Новый клиент">
            <UserPlus className="size-4" />
            <Label>Новый клиент</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}

function AccountMenu({ user, compact }: { user: User; compact?: boolean }) {
  const logout = useLogout()
  const badge = (
    <span className="bg-success-tone-soft text-accent grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold">
      {initials(user.name)}
    </span>
  )
  return (
    <Dropdown>
      {compact ? (
        <Button isIconOnly variant="ghost" aria-label={`Профиль: ${user.name}`}>
          {badge}
        </Button>
      ) : (
        <Button variant="ghost" className="h-auto w-full justify-start gap-3 rounded-xl px-2 py-2">
          {badge}
          <span className="min-w-0 flex-1 text-left">
            <span className="block truncate text-sm font-medium">{user.name}</span>
            <span className="text-muted block text-xs font-normal">{ROLE[user.role]}</span>
          </span>
          <ChevronsUpDown className="text-muted size-4" />
        </Button>
      )}
      <Dropdown.Popover placement={compact ? 'bottom end' : 'top start'}>
        {compact ? (
          <div className="border-separator border-b px-4 py-3">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-muted text-xs">{ROLE[user.role]}</p>
          </div>
        ) : null}
        <Dropdown.Menu aria-label="Профиль" onAction={() => logout.mutate()}>
          <Dropdown.Item id="logout" textValue="Выйти">
            <LogOut className="size-4" />
            <Label>Выйти</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  const user = useSession().data!.user!

  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which is not a cleanup function.
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <ActionsProvider>
      <div className="mx-auto max-w-6xl md:grid md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10 md:px-6">
        <aside className="sticky top-0 hidden h-dvh flex-col py-7 md:flex">
          <Link to="/debts" className="mb-7 rounded-lg px-2">
            <Logo className="text-lg" />
          </Link>
          <CreateMenu />
          <nav aria-label="Разделы" className="mt-5 grid gap-1">
            <NavItems layout="side" />
          </nav>
          <div className="mt-auto">
            <AccountMenu user={user} />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:hidden">
            <Link to="/debts" className="rounded-lg">
              <Logo />
            </Link>
            <AccountMenu user={user} compact />
          </div>
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-4 pt-3 pb-32 md:px-0 md:pt-8 md:pb-16"
          >
            <Outlet />
          </motion.main>
        </div>
      </div>

      <div className="from-background via-background/85 pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-center gap-2.5 bg-linear-to-t to-transparent px-4 pt-8 pb-[max(0.75rem,env(safe-area-inset-bottom))] *:pointer-events-auto md:hidden">
        <nav
          aria-label="Разделы"
          className="bg-surface flex flex-1 rounded-full p-1 shadow-[0_6px_24px_rgb(22_33_30/0.14),0_0_0_1px_rgb(22_33_30/0.05)]"
        >
          <NavItems layout="bar" />
        </nav>
        <CreateMenu compact />
      </div>
    </ActionsProvider>
  )
}
