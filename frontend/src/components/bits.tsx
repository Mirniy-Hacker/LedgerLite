import { Button, Skeleton } from '@heroui/react'
import { CloudOff, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { ApiError } from '@/api/http'
import type { Invoice, InvoiceStatus } from '@/api/types'
import { dueLabel } from '@/lib/dates'
import { STATUS } from '@/lib/labels'
import { formatMoney } from '@/lib/money'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

export function Money({ value, className }: { value: string; className?: string }) {
  return <span className={cx('whitespace-nowrap', !className?.includes('proportional') && 'tabular-nums', className)}>{formatMoney(value)}</span>
}

export function StatusChip({ status }: { status: InvoiceStatus }) {
  const { label, tone } = STATUS[status]
  return (
    <span
      className={cx(
        'inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap',
        tone,
      )}
    >
      {label}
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

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cx('bg-surface shadow-surface overflow-hidden rounded-2xl', className)}>
      {children}
    </section>
  )
}

export function PageHeader({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="mb-4 md:mb-6">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-[1.75rem]">{title}</h1>
        {action}
      </div>
      {children}
    </header>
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
    <div className="flex flex-col items-center px-6 py-14 text-center">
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
      title="Не удалось загрузить"
      action={
        <Button variant="secondary" onPress={retry}>
          Повторить
        </Button>
      }
    >
      {error instanceof ApiError ? error.message : 'Повторите попытку.'}
    </EmptyNote>
  )
}

export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Загрузка" className="divide-separator divide-y">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center justify-between gap-6 px-4 py-4 md:px-5">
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
