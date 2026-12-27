import type { ReactNode } from 'react'
import { type CardTab, TabbedViews } from './CardTabs'
import { ActionRow, cx } from './bits'

/** What the side panel adds to the first line of a record: Back, the full page, Close. */
export interface QuickControls {
  leading?: ReactNode
  trailing: ReactNode
}

/**
 * A record at a glance: the summary and the actions stay put, only the chosen tab scrolls.
 * On phones it is a sheet, and it takes the whole height when there is a lot to read.
 */
export function QuickFrame({
  head,
  label,
  tabs,
  actions,
  isLong,
}: {
  head: ReactNode
  label: string
  tabs: CardTab[]
  actions?: ReactNode
  isLong?: boolean
}) {
  return (
    <div
      className={cx(
        'flex min-h-0 flex-col md:h-full',
        isLong
          ? 'max-md:h-[calc(var(--visual-viewport-height,100dvh)-1.75rem)]'
          : 'max-md:h-[min(39rem,calc(var(--visual-viewport-height,100dvh)-1.75rem))]',
      )}
    >
      <div className="shrink-0 px-4 pb-3 md:px-5 md:pt-3">{head}</div>
      {/* HeroUI drags the sheet by anything outside its body. */}
      <div data-slot="drawer-body" className="border-separator flex min-h-0 flex-1 flex-col border-t">
        <TabbedViews
          label={label}
          tabs={tabs}
          panelClassName="@container overflow-y-auto overscroll-contain"
        />
      </div>
      {actions ? (
        <footer className="border-separator bg-surface shrink-0 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-5">
          <ActionRow>{actions}</ActionRow>
        </footer>
      ) : null}
    </div>
  )
}
