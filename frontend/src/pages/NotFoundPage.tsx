import { FileQuestion } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyNote } from '@/components/bits'

export function NotFoundPage() {
  return (
    <EmptyNote
      icon={FileQuestion}
      title="Здесь ничего нет"
      action={
        <Link to="/debts" className="text-accent font-medium underline underline-offset-4">
          К задолженностям
        </Link>
      }
    >
      Запись удалена, перемещена или недоступна вашей учётной записи.
    </EmptyNote>
  )
}
