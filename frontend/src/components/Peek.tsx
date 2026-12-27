import { Button, Drawer } from '@heroui/react'
import { ArrowLeft, Maximize2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { shell } from '@/i18n/messages/shell'
import { ClientQuick } from '@/features/ClientQuick'
import { InvoiceQuick } from '@/features/InvoiceQuick'
import { PEEK_KINDS, type PeekKind, useIsWide, usePeek } from '@/lib/hooks'
import type { QuickControls } from './QuickFrame'

interface Target {
  kind: PeekKind
  id: number
}

function useTarget(): Target | null {
  const [params] = useSearchParams()
  for (const kind of PEEK_KINDS) {
    const id = Number(params.get(kind))
    if (Number.isInteger(id) && id > 0) return { kind, id }
  }
  return null
}

/** A client or an invoice over the current screen: the list stays exactly where it was. */
export function PeekHost() {
  const target = useTarget()
  const { pathname } = useLocation()
  const { close, depth } = usePeek()
  const navigate = useNavigate()
  const isWide = useIsWide()
  // The last content stays while the panel slides away.
  const [shown, setShown] = useState(target)
  const current = target ?? shown
  useEffect(() => {
    if (target) setShown(target)
  }, [target?.kind, target?.id])

  // Leaving for a full page must not leave the panel's ghost behind.
  useEffect(() => setShown(null), [pathname])

  const controls: QuickControls = {
    leading:
      depth > 1 ? (
        <Button
          isIconOnly
          variant="ghost"
          aria-label={t(common.back)}
          className="-ml-2"
          onPress={() => void navigate(-1)}
        >
          <ArrowLeft />
        </Button>
      ) : null,
    trailing: (
      <>
        {current ? (
          <Link
            to={`/${current.kind}s/${current.id}`}
            aria-label={t(shell.openPage)}
            title={t(shell.openPage)}
            className="text-muted hover:text-foreground hover:bg-default grid size-9 place-items-center rounded-lg transition-colors pointer-coarse:size-11"
          >
            <Maximize2 className="size-4" aria-hidden />
          </Link>
        ) : null}
        <Button isIconOnly variant="ghost" aria-label={t(common.close)} onPress={close}>
          <X />
        </Button>
      </>
    ),
  }

  return (
    <Drawer.Backdrop isOpen={!!target} onOpenChange={(open) => !open && close()}>
      <Drawer.Content placement={isWide ? 'right' : 'bottom'}>
        <Drawer.Dialog className="bg-surface max-h-none! max-w-none! gap-0 overflow-hidden p-0 md:rounded-l-2xl! md:w-[clamp(26rem,36vw,34rem)]!">
          <Drawer.Handle className="pt-2 pb-1 md:hidden" />
          {current?.kind === 'invoice' ? (
            <InvoiceQuick key={current.id} id={current.id} controls={controls} />
          ) : current?.kind === 'client' ? (
            <ClientQuick key={current.id} id={current.id} controls={controls} />
          ) : null}
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}
