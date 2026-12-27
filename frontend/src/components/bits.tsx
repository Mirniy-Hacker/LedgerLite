import { Button, Skeleton } from '@heroui/react'
import { CloudOff, FileQuestion, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { type ReactNode, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { ApiError } from '@/api/http'
import type { Invoice, InvoiceStatus } from '@/api/types'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { shell } from '@/i18n/messages/shell'
import { dueLabel } from '@/lib/dates'
import { type PeekKind, peekSearch } from '@/lib/hooks'
import { STATUS } from '@/lib/labels'
import { formatMoney, moneyParts, toMinor } from '@/lib/money'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

export function Money({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cx('whitespace-nowrap tabular-nums', className)}>{formatMoney(value)}</span>
  )
}

/**
 * An amount that settles into place when the server has confirmed a new one. The figure
 * itself never runs through values that do not exist, and nothing moves on first sight.
 */
export function LiveMoney({ value, className }: { value: string; className?: string }) {
  const isShown = useRef(false)
  useEffect(() => {
    isShown.current = true
  }, [])
  return (
    <motion.span
      key={value}
      className={cx('inline-block', className)}
      initial={isShown.current ? { opacity: 0, y: 5 } : false}
      animate={{ opacity: 1, y: 0 }}
    >
      <Money value={value} />
    </motion.span>
  )
}

/** For columns: kopecks are always there, so digits line up, but they step back. */
export function MoneyCell({ value, className }: { value: string; className?: string }) {
  if (toMinor(value) === 0n) return <span className="text-muted">—</span>
  const [whole, rest] = moneyParts(value)
  return (
    <span className={cx('whitespace-nowrap tabular-nums', className)}>
      {whole}
      <span className="font-normal opacity-55">{rest}</span>
    </span>
  )
}

export function StatusChip({ status }: { status: InvoiceStatus }) {
  const { label, tone } = STATUS[status]
  return (
    <span
      className={cx(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap',
        tone,
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden />
      {t(label)}
    </span>
  )
}

export function DueLabel({ invoice, className }: { invoice: Invoice; className?: string }) {
  const isOverdue = invoice.days_overdue > 0
  return (
    <span className={cx(isOverdue ? 'text-danger-tone font-medium' : 'text-muted', className)}>
      {dueLabel(invoice.due_on, invoice.days_overdue)}
    </span>
  )
}

/** Opens a client or an invoice over the current screen, without leaving it. */
export function PeekLink({
  kind,
  id,
  className,
  children,
}: {
  kind: PeekKind
  id: number
  className?: string
  children: ReactNode
}) {
  const { search, state } = useLocation()
  return (
    <Link
      to={{ search: peekSearch(search, kind, id) }}
      state={{ peek: (state?.peek ?? 0) + 1 }}
      preventScrollReset
      className={className}
    >
      {children}
    </Link>
  )
}

/** Buttons side by side; one that does not fit takes the next line instead of the edge. */
export function ActionRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('flex flex-wrap gap-2 *:min-w-0 *:grow', className)}>{children}</div>
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cx('bg-surface shadow-surface overflow-clip rounded-2xl', className)}>
      {children}
    </section>
  )
}

export function PanelHeader({
  title,
  note,
  children,
}: {
  title: string
  note?: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="flex min-h-12 items-center justify-between gap-3 px-4 pt-2 pb-1 md:px-5">
      <h2 className="flex min-w-0 items-baseline gap-2 text-[0.9375rem] font-semibold">
        <span className="truncate">{title}</span>
        {note ? <span className="text-muted shrink-0 text-sm font-normal">{note}</span> : null}
      </h2>
      {children}
    </header>
  )
}

export interface Figure {
  label: string
  /** Nothing yet: a placeholder is shown, never a zero that may be wrong. */
  value: string | undefined
  note?: ReactNode
  tone?: 'danger' | 'success'
  /** The list behind the figure; the whole cell opens it. */
  to?: string
}

/** Key figures in one strip, split by hairlines. Two by two on phones; a third one is a line. */
export function Figures({ items, className }: { items: Figure[]; className?: string }) {
  const isThree = items.length === 3
  return (
    <dl
      className={cx(
        'bg-separator grid grid-cols-2 gap-px',
        isThree ? '@lg:grid-cols-3' : '@xl:grid-cols-4',
        className,
      )}
    >
      {items.map(({ label, value, note, tone, to }) => (
        <div
          key={label}
          className={cx(
            'bg-surface relative min-w-0 px-4 py-2.5 transition-colors @lg:py-3 md:first:pl-5 @4xl:px-5',
            isThree &&
              '@max-lg:last:col-span-2 @max-lg:last:flex @max-lg:last:items-baseline @max-lg:last:gap-2 @max-lg:last:py-2 @max-lg:last:[&>dd]:order-1 @max-lg:last:[&>dd]:mt-0 @max-lg:last:[&>dd]:text-sm @max-lg:last:[&>dd:last-child]:order-0 @max-lg:last:[&>dd:last-child]:text-xs',
            to && 'hover:bg-surface-secondary',
          )}
        >
          <dt className="text-muted text-[0.8125rem]">{label}</dt>
          <dd
            className={cx(
              'mt-0.5 text-lg leading-tight font-semibold tracking-tight @4xl:text-2xl',
              isThree && '@max-lg:in-[div:last-child]:ml-auto',
              tone === 'danger' && value && toMinor(value) > 0n && 'text-danger-tone',
              tone === 'success' && value && toMinor(value) > 0n && 'text-success-tone',
            )}
          >
            {value === undefined ? (
              <Skeleton className="my-0.5 h-6 w-28 max-w-full rounded-md" />
            ) : to ? (
              <Link to={to} className="after:absolute after:inset-0">
                <LiveMoney value={value} />
              </Link>
            ) : (
              <LiveMoney value={value} />
            )}
          </dd>
          {note ? (
            <dd className="text-muted mt-0.5 truncate text-xs @lg:text-[0.8125rem]">{note}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  )
}

export function EmptyNote({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <Icon className="text-muted mb-3 size-7" strokeWidth={1.6} aria-hidden />
      <p className="font-medium">{title}</p>
      {children ? <p className="text-muted mt-1 max-w-xs text-sm">{children}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <EmptyNote
      icon={CloudOff}
      title={t(shell.loadFailed)}
      action={
        <Button variant="secondary" onPress={retry}>
          {t(shell.retry)}
        </Button>
      }
    >
      {error instanceof ApiError ? error.message : t(shell.tryAgain)}
    </EmptyNote>
  )
}

export function NotFoundNote() {
  return (
    <EmptyNote
      icon={FileQuestion}
      title={t(shell.notFound)}
      action={
        <Link to="/overview" className="text-accent font-medium underline underline-offset-4">
          {t(shell.toOverview)}
        </Link>
      }
    >
      {t(shell.notFoundNote)}
    </EmptyNote>
  )
}

export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label={t(common.loading)} className="divide-separator divide-y">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center justify-between gap-6 px-4 py-3 md:px-5">
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-3/5 rounded-md" />
            <Skeleton className="h-3 w-2/5 rounded-md" />
          </div>
          <Skeleton className="h-4 w-20 rounded-md" />
        </div>
      ))}
    </div>
  )
}
