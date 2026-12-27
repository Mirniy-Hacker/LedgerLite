import { Button, Dropdown, Label, Popover, SearchField } from '@heroui/react'
import { ArrowDownUp, SlidersHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'
import { t } from '@/i18n'
import { shell } from '@/i18n/messages/shell'
import { AccountMenu } from './AccountMenu'
import { cx } from './bits'
import { Choice } from './fields'

export interface Filter {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  options: { id: string; label: string }[]
  /** Important enough to stand in the row itself where there is room for it. */
  isInline?: boolean
}

// Selects cannot hold an empty key.
const NONE = 'none'

function FilterChoice({ filter, inRow }: { filter: Filter; inRow?: boolean }) {
  return (
    <Choice
      label={filter.label}
      hideLabel={inRow}
      value={filter.value || NONE}
      onChange={(next) => filter.onChange(!next || next === NONE ? '' : next)}
      options={filter.options.map((option) => ({ ...option, id: option.id || NONE }))}
    />
  )
}

function FilterMenu({ filters }: { filters: Filter[] }) {
  const active = filters.filter((filter) => filter.value).length
  const hidden = filters.filter((filter) => !filter.isInline)
  const activeHidden = hidden.filter((filter) => filter.value).length
  const badge = 'bg-accent grid h-4.5 min-w-4.5 place-items-center rounded-full px-1 text-[0.6875rem] text-white'
  return (
    <Popover>
      <Button
        variant="outline"
        aria-label={active ? t(shell.filtersActive, { count: active }) : t(shell.filters)}
        className={cx('max-xl:px-2.5', !hidden.length && 'lg:hidden')}
      >
        <SlidersHorizontal />
        <span className="hidden xl:inline">{t(shell.filters)}</span>
        {active ? <span className={cx(badge, 'lg:hidden')}>{active}</span> : null}
        {activeHidden ? <span className={cx(badge, 'max-lg:hidden')}>{activeHidden}</span> : null}
      </Button>
      <Popover.Content placement="bottom end" className="w-72">
        <Popover.Dialog aria-label={t(shell.filters)}>
          <div className="grid gap-4">
            {filters.map((filter) => (
              <div key={filter.id} className={cx(filter.isInline && 'lg:hidden')}>
                <FilterChoice filter={filter} />
              </div>
            ))}
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              isDisabled={!active}
              onPress={() => filters.forEach((filter) => filter.value && filter.onChange(''))}
            >
              {t(shell.resetFilters)}
            </Button>
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  )
}

export interface SortOption {
  id: string
  label: string
}

function SortMenu({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (value: string) => void
  options: SortOption[]
}) {
  const current = options.find((option) => option.id === value) ?? options[0]
  return (
    <Dropdown>
      <Button
        variant="outline"
        aria-label={t(shell.sortingBy, { order: current.label })}
        className="max-xl:px-2.5"
      >
        <ArrowDownUp />
        <span className="hidden xl:inline">{current.label}</span>
      </Button>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu
          aria-label={t(shell.sorting)}
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[current.id]}
          onAction={(key) => onChange(String(key))}
        >
          {options.map((option) => (
            <Dropdown.Item key={option.id} id={option.id} textValue={option.label}>
              <Dropdown.ItemIndicator />
              <Label>{option.label}</Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}

/** Title, search, filters, sorting and the main action in one line that stays in view. */
export function Toolbar({
  title,
  count,
  search,
  filters = [],
  sorting,
  children,
}: {
  title: string
  count?: number
  search?: { label: string; text: string; setText: (value: string) => void }
  filters?: Filter[]
  sorting?: { value: string; onChange: (value: string) => void; options: SortOption[] }
  /** The main action. Phones have it in the bottom bar. */
  children?: ReactNode
}) {
  return (
    <header className="bg-background -mx-4 flex flex-wrap items-center gap-2 px-4 pt-2 pb-3 md:sticky md:top-0 md:z-10 md:-mx-6 md:h-16 md:flex-nowrap md:px-6 md:py-0">
      <h1 className="min-w-0 text-xl font-semibold tracking-tight md:mr-2 md:shrink-0">{title}</h1>
      {count === undefined ? null : (
        <span className="text-muted -ml-0.5 text-sm tabular-nums md:-ml-3 md:mr-2">{count}</span>
      )}
      <div className={cx('ml-auto md:hidden', !search && 'order-1 ml-0')}>
        <AccountMenu isCompact />
      </div>
      {search ? <div className="basis-full md:hidden" /> : <div className="flex-1 md:hidden" />}
      {search ? (
        <SearchField
          className="toolbar-control min-w-0 flex-1 md:max-w-80"
          aria-label={search.label}
          value={search.text}
          onChange={search.setText}
        >
          <SearchField.Group className="w-full">
            <SearchField.SearchIcon />
            <SearchField.Input
              placeholder={search.label}
              className="w-full min-w-0 text-base text-ellipsis md:text-sm"
            />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      ) : null}
      {filters
        .filter((filter) => filter.isInline)
        .map((filter) => (
          <div key={filter.id} className="toolbar-control hidden w-44 shrink-0 lg:block">
            <FilterChoice filter={filter} inRow />
          </div>
        ))}
      {filters.length ? <FilterMenu filters={filters} /> : null}
      {sorting ? <SortMenu {...sorting} /> : null}
      {children ? (
        <div className="ml-auto hidden shrink-0 items-center gap-2 md:flex">{children}</div>
      ) : null}
    </header>
  )
}
