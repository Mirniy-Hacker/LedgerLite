import { t } from '@/i18n'
import { shell } from '@/i18n/messages/shell'
import { Button, Spinner } from '@heroui/react'

export function MoreButton({
  query,
}: {
  query: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown }
}) {
  if (!query.hasNextPage) return null
  return (
    <div className="my-3 flex justify-center">
      <Button
        variant="outline"
        isPending={query.isFetchingNextPage}
        onPress={() => query.fetchNextPage()}
      >
        {query.isFetchingNextPage ? <Spinner size="sm" color="current" /> : null}
        {query.isFetchingNextPage ? t(shell.loadingMore) : t(shell.showMore)}
      </Button>
    </div>
  )
}
