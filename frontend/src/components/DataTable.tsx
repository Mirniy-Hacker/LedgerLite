import { ArrowDown, ArrowUp } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'
import { cx } from './bits'
import { type MenuEntry, MoreMenu, useContextMenu } from './Menu'

export interface Column<T> {
  id: string
  header: string
  cell: (row: T) => ReactNode
  /** Width and the container size from which the column appears, for example `w-32 hidden @4xl:table-cell`. */
  className?: string
  align?: 'right'
  /** The `ordering` value of the API, without a sign. */
  sort?: string
  /** Text columns start from A, figures from the largest. */
  sortFirst?: 'asc' | 'desc'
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
  actionsClassName,
  isSticky,
}: {
  columns: Column<T>[]
  sorting?: Sorting
  actionsClassName: string
  isSticky?: boolean
}) {
  const field = sorting?.value.replace('-', '')
  const isDescending = sorting?.value.startsWith('-')
  return (
    <thead className={cx('text-muted text-xs', isSticky && 'sticky top-16 z-[5]')}>
      <tr className="bg-surface-secondary [&>th]:border-separator [&>th]:border-b">
        {columns.map(({ id, header, className, align, sort, sortFirst = 'desc' }) => {
          const isActive = !!sort && sort === field
          const Arrow = isDescending ? ArrowDown : ArrowUp
          const arrow = <Arrow className={cx('size-3', !isActive && 'opacity-0')} aria-hidden />
          return (
            <th
              key={id}
              scope="col"
              aria-sort={isActive ? (isDescending ? 'descending' : 'ascending') : undefined}
              className={cx('cell h-9 py-0! font-medium', align === 'right' ? 'text-right' : 'text-left', className)}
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
        <th scope="col" className={cx('cell', actionsClassName)}>
          <span className="sr-only">Действия</span>
        </th>
      </tr>
    </thead>
  )
}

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
  const actionsClassName = quickAction ? 'w-24 @5xl:w-38' : 'w-14'
  return (
    <table aria-label={label} className="w-full table-fixed border-separate border-spacing-0 text-sm">
      <HeaderRow
        columns={columns}
        sorting={sorting}
        actionsClassName={actionsClassName}
        isSticky={isSticky}
      />
      <tbody>
        {rows.map((row) => (
          <Row
            key={rowKey(row)}
            row={row}
            columns={columns}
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
      {columns.map(({ id, cell, className: size, align }) => (
        <td key={id} className={cx('cell h-13', align === 'right' && 'text-right', size)}>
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
