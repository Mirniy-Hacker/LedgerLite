import { Button } from '@heroui/react'
import { TriangleAlert } from 'lucide-react'
import { EmptyNote } from '@/components/bits'

export function CrashPage() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <EmptyNote
        icon={TriangleAlert}
        title="Экран не открылся"
        action={<Button onPress={() => window.location.assign('/')}>Обновить</Button>}
      >
        Данные в сохранности. Обновите страницу, чтобы продолжить.
      </EmptyNote>
    </main>
  )
}
