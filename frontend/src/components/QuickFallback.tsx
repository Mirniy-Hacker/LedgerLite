import { Drawer } from '@heroui/react'
import { ApiError } from '@/api/http'
import { LoadError, NotFoundNote } from './bits'
import type { QuickControls } from './QuickFrame'
import { CardSkeleton } from './skeletons'

/** The side panel before its record arrives, or instead of it. */
export function QuickFallback({
  query,
  controls,
  title,
}: {
  query: { error: unknown; isError: boolean; refetch: () => unknown }
  controls: QuickControls
  title: string
}) {
  const isMissing = query.error instanceof ApiError && query.error.status === 404
  return (
    <div className="max-md:h-[min(39rem,calc(var(--visual-viewport-height,100dvh)-1.75rem))]">
      <div className="flex min-h-9 items-center gap-2 px-4 md:px-5 md:pt-3">
        {controls.leading}
        <Drawer.Heading className="text-muted text-sm">{title}</Drawer.Heading>
        <div className="-mr-2 ml-auto flex">{controls.trailing}</div>
      </div>
      {isMissing ? (
        <NotFoundNote />
      ) : query.isError ? (
        <LoadError error={query.error} retry={() => query.refetch()} />
      ) : (
        <CardSkeleton />
      )}
    </div>
  )
}
