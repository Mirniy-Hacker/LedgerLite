import { Button } from '@heroui/react'

export function MoreButton({
  query,
}: {
  query: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown }
}) {
  if (!query.hasNextPage) return null
  return (
    <div className="mt-4 flex justify-center">
      <Button
        variant="secondary"
        isPending={query.isFetchingNextPage}
        onPress={() => query.fetchNextPage()}
      >
        {query.isFetchingNextPage ? 'Загружаем…' : 'Показать ещё'}
      </Button>
    </div>
  )
}
