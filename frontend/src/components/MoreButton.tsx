import { Button } from '@heroui/react'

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
        {query.isFetchingNextPage ? 'Загружаем…' : 'Показать ещё'}
      </Button>
    </div>
  )
}
