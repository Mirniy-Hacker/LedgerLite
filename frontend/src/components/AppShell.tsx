import {
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  Users,
  Wallet,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useAnalytics } from '@/api/queries'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { shell } from '@/i18n/messages/shell'
import { ActionsProvider } from '@/features/actions'
import { PEEK_KINDS, useMediaQuery } from '@/lib/hooks'
import { AccountMenu } from './AccountMenu'
import { cx } from './bits'
import { CreateMenu } from './CreateMenu'
import { Logo } from './Logo'
import { ContextMenuProvider } from './Menu'
import { PeekHost } from './Peek'

const NAV = [
  { to: '/overview', label: shell.overview, icon: LayoutDashboard },
  { to: '/debts', label: shell.debts, short: shell.debtsShort, icon: Wallet },
  { to: '/invoices', label: common.invoices, icon: ReceiptText },
  { to: '/clients', label: common.clients, icon: Users },
]

/** Each section keeps its filters while you are elsewhere; its own link resets them. */
function useSectionLinks() {
  const { pathname, search } = useLocation()
  const [kept, setKept] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!NAV.some(({ to }) => to === pathname)) return
    const params = new URLSearchParams(search)
    for (const kind of PEEK_KINDS) params.delete(kind)
    setKept((previous) => ({ ...previous, [pathname]: params.size ? `?${params}` : '' }))
  }, [pathname, search])
  return (to: string) => (to === pathname ? to : `${to}${kept[to] ?? ''}`)
}

function useCollapsed() {
  const isRoomy = useMediaQuery('(min-width: 1024px)')
  const [preferred, setPreferred] = useState(() => localStorage.getItem('sidebar') === 'icons')
  return {
    isRoomy,
    isCollapsed: !isRoomy || preferred,
    toggle: () =>
      setPreferred((previous) => {
        localStorage.setItem('sidebar', previous ? 'full' : 'icons')
        return !previous
      }),
  }
}

function Tip({ children }: { children: string }) {
  return (
    <span
      aria-hidden
      className="bg-foreground pointer-events-none absolute left-full z-30 ml-3 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {children}
    </span>
  )
}

function Sidebar({ linkTo }: { linkTo: (to: string) => string }) {
  const { isCollapsed, isRoomy, toggle } = useCollapsed()
  const overdue = useAnalytics({ months: 6, manager: null }).data?.debt.overdue_invoices
  const Toggle = isCollapsed ? PanelLeftOpen : PanelLeftClose
  const item = cx(
    'group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors pointer-coarse:h-11',
  )
  return (
    <aside
      className={cx(
        'border-border bg-surface sticky top-0 z-20 hidden h-dvh shrink-0 flex-col border-r px-3 pb-3 transition-[width] duration-200 motion-reduce:transition-none md:flex',
        isCollapsed ? 'w-16' : 'w-56',
      )}
    >
      <Link
        to="/overview"
        aria-label={t(shell.home)}
        className="flex h-16 shrink-0 items-center rounded-lg px-1"
      >
        <Logo isMark={isCollapsed} />
      </Link>
      <nav aria-label={t(shell.sections)} className="grid gap-0.5">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={linkTo(to)}
            aria-label={t(label)}
            className={({ isActive }) =>
              cx(
                item,
                isActive
                  ? 'text-accent-soft-foreground'
                  : 'text-neutral-tone hover:bg-surface-secondary hover:text-foreground',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <motion.span
                    layoutId="nav-side"
                    className="bg-accent-soft absolute inset-0 rounded-lg"
                    transition={{ type: 'spring', bounce: 0.1, duration: 0.35 }}
                  />
                ) : null}
                <Icon className="relative size-4.5 shrink-0" strokeWidth={1.9} aria-hidden />
                {isCollapsed ? (
                  <Tip>{t(label)}</Tip>
                ) : (
                  <span className="relative min-w-0 flex-1 truncate">{t(label)}</span>
                )}
                {to === '/debts' && overdue ? (
                  isCollapsed ? (
                    <span className="border-surface absolute top-1.5 right-1.5 size-2 rounded-full border bg-[var(--aging-3)]" />
                  ) : (
                    <span
                      title={t(shell.overdueInvoices)}
                      className="bg-danger-tone-soft text-danger-tone relative rounded-md px-1.5 text-xs leading-5 tabular-nums"
                    >
                      {overdue}
                    </span>
                  )
                ) : null}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto grid gap-1.5">
        {isRoomy ? (
          <button
            type="button"
            onClick={toggle}
            aria-label={t(isCollapsed ? shell.expandPanel : shell.collapsePanel)}
            className={cx(item, 'text-muted hover:bg-surface-secondary hover:text-foreground cursor-pointer')}
          >
            <Toggle className="size-4.5 shrink-0" strokeWidth={1.9} aria-hidden />
            {isCollapsed ? <Tip>{t(shell.expandPanel)}</Tip> : t(shell.collapse)}
          </button>
        ) : null}
        <div className="border-separator border-t pt-2">
          <AccountMenu isCompact={isCollapsed} />
        </div>
      </div>
    </aside>
  )
}

function BottomBar({ linkTo }: { linkTo: (to: string) => string }) {
  const items = NAV.map(({ to, label, short, icon: Icon }) => (
    <NavLink
      key={to}
      to={linkTo(to)}
      className={({ isActive }) =>
        cx(
          'flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium transition-colors',
          isActive ? 'text-accent' : 'text-muted',
        )
      }
    >
      <Icon className="size-5" strokeWidth={1.9} aria-hidden />
      {t(short ?? label)}
    </NavLink>
  ))
  return (
    <div className="border-border bg-surface fixed inset-x-0 bottom-0 z-20 border-t px-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden">
      <nav aria-label={t(shell.sections)} className="flex items-center">
        {items.slice(0, 2)}
        <div className="flex flex-1 justify-center">
          <CreateMenu inBar />
        </div>
        {items.slice(2)}
      </nav>
    </div>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  const linkTo = useSectionLinks()
  const isPhone = !useMediaQuery('(min-width: 768px)')

  return (
    <ContextMenuProvider>
      <ActionsProvider>
        {/* The insets keep the notch of a phone held sideways off the content. */}
        <div className="flex min-h-dvh pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
          <Sidebar linkTo={linkTo} />
          <motion.main
            key={pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18 }}
            className="w-full min-w-0 flex-1 px-4 pt-[env(safe-area-inset-top)] pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-6 md:pb-4"
          >
            <Outlet />
          </motion.main>
        </div>
        {isPhone ? <BottomBar linkTo={linkTo} /> : null}
        <PeekHost />
        {/* A section reopens where it was left; filters and panels do not move it. */}
        <ScrollRestoration getKey={(location) => location.pathname} />
      </ActionsProvider>
    </ContextMenuProvider>
  )
}
