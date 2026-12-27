import { ArrowDown, ArrowUp } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'
import { t } from '@/i18n'
import { shell } from '@/i18n/messages/shell'
import { useRoom } from '@/lib/hooks'
import { cx } from './bits'
import { type MenuEntry, MoreMenu, useContextMenu } from './Menu'

export interface Column<T> {
  id: string
  header: string
  cell: (row: T) => ReactNode
  /** What the content needs, in rem with padding. */
  size: number
  /** Text gets more of the spare width than dates and figures. */
  isText?: boolean
  align?: 'right'
  /**
   * Columns without a step are always there. The others join step by step, a whole step
   * at a time, while the table has room for them.
   */
  step?: number
  /** The compact column that this one, together with its step, makes unnecessary. */
  replaces?: string
  /** The `ordering` value of the API, without a sign. */
  sort?: string
  /** Text columns start from A, figures from the largest. */
  sortFirst?: 'asc' | 'desc'
}

const sizeOf = (columns: Column<never>[]) => columns.reduce((sum, { size }) => sum + size, 0)

/** The richest set of columns that fits into this many rem. */
export function fitColumns<T>(all: Column<T>[], room: number) {
  let chosen = all.filter(({ step }) => !step)
  const steps = [...new Set(all.map(({ step }) => step ?? 0))].filter(Boolean).sort((a, b) => a - b)
  for (const step of steps) {
    const added = all.filter((column) => column.step === step)
    const replaced = added.map(({ replaces }) => replaces)
    const next = [...chosen.filter(({ id }) => !replaced.includes(id)), ...added]
    // Spare width goes to the text already shown rather than to a less important column.
    if (sizeOf(next as Column<never>[]) > room) break
    chosen = next
  }
  return all.filter((column) => chosen.includes(column))
}

/**
 * Chooses the columns for the measured width of a table, so an open side bar counts as
 * well as the monitor, and shares the spare width out by content instead of equally.
 */
export function useColumns<T>(all: Column<T>[], actions: (room: number) => number) {
  const [ref, room] = useRoom()
  const actionsSize = actions(room)
  const columns = fitColumns(all, room - actionsSize)
  const spare = room - actionsSize - sizeOf(columns as Column<never>[])
  const weight = ({ size, isText }: Column<T>) => (isText ? size * 3 : spare > 0 ? size : 0)
  const weights = columns.reduce((sum, column) => sum + weight(column), 0) || 1
  const share = (size: number) => (room ? `${(size / room) * 100}%` : undefined)
  const colgroup = (
    <colgroup>
      {columns.map((column) => (
        <col
          key={column.id}
          style={{ width: share(column.size + (spare * weight(column)) / weights) }}
        />
      ))}
      <col style={{ width: share(actionsSize) }} />
    </colgroup>
  )
  return { ref, columns, colgroup }
}

export interface Sorting {
  value: string
  onChange: (value: string) => void
}

export interface RowMenu {
  label: string
  items: MenuEntry[]
}

const isInteractive = (target: EventTarget) =>
  target instanceof Element && !!target.closest('a, button, input, [role="menu"]')

/** Opens the row on a click anywhere but on its links and buttons. */
export function useRowEvents(menu: () => RowMenu, onOpen: () => void) {
  const openContextMenu = useContextMenu()
  return {
    onClick: (event: MouseEvent) => {
      if (!event.currentTarget.contains(event.target as Node) || isInteractive(event.target)) return
      if (!window.getSelection()?.toString()) onOpen()
    },
    onContextMenu: (event: MouseEvent) => {
      const { label, items } = menu()
      openContextMenu(event, label, items)
    },
  }
}

export function HeaderRow<T>({
  columns,
  sorting,
  isSticky,
}: {
  columns: Column<T>[]
  sorting?: Sorting
  isSticky?: boolean
}) {
  const field = sorting?.value.replace('-', '')
  const isDescending = sorting?.value.startsWith('-')
  return (
    <thead className={cx('text-muted text-xs', isSticky && 'sticky top-16 z-[5]')}>
      <tr className="bg-surface-secondary [&>th]:border-separator [&>th]:border-b">
        {columns.map(({ id, header, align, sort, sortFirst = 'desc' }) => {
          const isActive = !!sort && sort === field
          const Arrow = isDescending ? ArrowDown : ArrowUp
          const arrow = <Arrow className={cx('size-3', !isActive && 'opacity-0')} aria-hidden />
          return (
            <th
              key={id}
              scope="col"
              aria-sort={isActive ? (isDescending ? 'descending' : 'ascending') : undefined}
              className={cx(
                'cell h-9 py-0! font-medium',
                align === 'right' ? 'text-right' : 'text-left',
              )}
            >
              {sort && sorting ? (
                <button
                  type="button"
                  onClick={() => {
                    const first = sortFirst === 'desc' ? `-${sort}` : sort
                    const second = sortFirst === 'desc' ? sort : `-${sort}`
                    sorting.onChange(sorting.value === first ? second : first)
                  }}
                  className={cx(
                    'hover:text-foreground inline-flex h-9 cursor-pointer items-center gap-1 rounded transition-colors',
                    isActive && 'text-foreground',
                  )}
                >
                  {/* Before right-aligned captions, so the caption stays above its figures. */}
                  {align === 'right' ? arrow : null}
                  {header}
                  {align === 'right' ? null : arrow}
                </button>
              ) : (
                header
              )}
            </th>
          )
        })}
        <th scope="col" className="cell">
          <span className="sr-only">{t(shell.actions)}</span>
        </th>
      </tr>
    </thead>
  )
}

/** Room for the quick action and ⋮; the action has a caption where the table is wide. */
export const quickActionSize = (room: number) => (room >= 64 ? 9.5 : 6)
const menuSize = () => 3.5

/**
 * A fixed-layout table: column widths never depend on the data. Quick actions live in
 * their own slots, so a row without one keeps exactly the same geometry.
 */
export function DataTable<T>({
  label,
  columns,
  rows,
  rowKey,
  sorting,
  menu,
  onOpen,
  quickAction,
  isSticky,
}: {
  label: string
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => number
  sorting?: Sorting
  menu: (row: T) => RowMenu
  onOpen: (row: T) => void
  quickAction?: (row: T) => ReactNode
  isSticky?: boolean
}) {
  const table = useColumns(columns, quickAction ? quickActionSize : menuSize)
  return (
    <table
      ref={table.ref}
      aria-label={label}
      className="w-full table-fixed border-separate border-spacing-0 text-sm"
    >
      {table.colgroup}
      <HeaderRow columns={table.columns} sorting={sorting} isSticky={isSticky} />
      <tbody>
        {rows.map((row) => (
          <Row
            key={rowKey(row)}
            row={row}
            columns={table.columns}
            menu={menu}
            onOpen={onOpen}
            quickAction={quickAction}
          />
        ))}
      </tbody>
    </table>
  )
}

export function Row<T>({
  row,
  columns,
  menu,
  onOpen,
  quickAction,
  className,
}: {
  row: T
  columns: Column<T>[]
  menu: (row: T) => RowMenu
  onOpen: (row: T) => void
  quickAction?: (row: T) => ReactNode
  className?: string
}) {
  const events = useRowEvents(
    () => menu(row),
    () => onOpen(row),
  )
  const { label, items } = menu(row)
  return (
    <tr
      {...events}
      className={cx(
        'hover:bg-surface-secondary cursor-pointer transition-colors [&:not(:last-child)>td]:border-b [&>td]:border-separator',
        className,
      )}
    >
      {columns.map(({ id, cell, align }) => (
        <td key={id} className={cx('cell h-13', align === 'right' && 'text-right')}>
          {cell(row)}
        </td>
      ))}
      <td className="cell">
        <div className="flex items-center justify-end gap-1">
          {quickAction?.(row)}
          <MoreMenu label={label} items={items} />
        </div>
      </td>
    </tr>
  )
}
