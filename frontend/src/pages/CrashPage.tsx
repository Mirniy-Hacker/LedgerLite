import { Button } from '@heroui/react'
import { TriangleAlert } from 'lucide-react'
import { t } from '@/i18n'
import { shell } from '@/i18n/messages/shell'
import { EmptyNote } from '@/components/bits'

export function CrashPage() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <EmptyNote
        icon={TriangleAlert}
        title={t(shell.crashed)}
        action={<Button onPress={() => window.location.assign('/')}>{t(shell.reload)}</Button>}
      >
        {t(shell.crashedNote)}
      </EmptyNote>
    </main>
  )
}
