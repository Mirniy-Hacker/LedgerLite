import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { Skeleton } from '@heroui/react'
import { Panel, RowsSkeleton } from './bits'

/** The strip of key figures. */
export function FiguresSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Panel className="@container">
      <div className="bg-separator grid grid-cols-2 gap-px @xl:grid-flow-col @xl:auto-cols-fr @xl:grid-cols-none">
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className="bg-surface grid gap-2 px-4 py-3 @max-xl:last:odd:col-span-2 md:px-5"
          >
            <Skeleton className="h-3 w-20 rounded-md" />
            <Skeleton className="h-6 w-32 max-w-full rounded-md" />
            <Skeleton className="h-3 w-24 rounded-md" />
          </div>
        ))}
      </div>
    </Panel>
  )
}

/** The overview before its figures arrive, in the same places. */
export function OverviewSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label={t(common.loading)}
      className="grid grid-cols-1 gap-3 md:gap-4 lg:h-[calc(100dvh-5rem)] lg:min-h-[34rem] lg:grid-rows-[auto_minmax(0,1.15fr)_minmax(0,1fr)] min-[2200px]:grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)]"
    >
      <FiguresSkeleton />
      {[0, 1].map((row) => (
        <div
          key={row}
          className="grid min-h-0 grid-cols-1 gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]"
        >
          {[0, 1].map((column) => (
            <Panel key={column} className={column ? 'max-lg:hidden' : ''}>
              <div className="px-4 pt-4 pb-2 md:px-5">
                <Skeleton className="h-4 w-36 rounded-md" />
              </div>
              {row || column ? (
                <RowsSkeleton rows={3} />
              ) : (
                <div className="h-52 px-4 pt-2 pb-5 md:px-5 lg:h-[calc(100%-2.5rem)]">
                  <Skeleton className="h-full rounded-xl" />
                </div>
              )}
            </Panel>
          ))}
        </div>
      ))}
    </div>
  )
}

/** An invoice or a client: the summary first, then the rows of a tab. */
export function CardSkeleton() {
  return (
    <div aria-busy="true" aria-label={t(common.loading)}>
      <div className="grid gap-2.5 px-4 pt-2 pb-4 md:px-5">
        <Skeleton className="h-5 w-3/5 rounded-md" />
        <Skeleton className="h-4 w-2/5 rounded-md" />
        <Skeleton className="mt-1 h-26 rounded-xl" />
      </div>
      <RowsSkeleton rows={3} />
    </div>
  )
}
