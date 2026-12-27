import { Button, Drawer } from '@heroui/react'
import { ArrowLeft, Maximize2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { ClientView } from '@/features/ClientView'
import { InvoiceView } from '@/features/InvoiceView'
import { PEEK_KINDS, type PeekKind, usePeek } from '@/lib/hooks'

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
  const back = () => (depth ? void navigate(-1) : close())
  // The last content stays while the panel slides away.
  const [shown, setShown] = useState(target)
  const current = target ?? shown
  useEffect(() => {
    if (target) setShown(target)
  }, [target?.kind, target?.id])

  // Leaving for a full page must not leave the panel's ghost behind.
  useEffect(() => setShown(null), [pathname])

  return (
    <Drawer.Backdrop isOpen={!!target} onOpenChange={(open) => !open && close()}>
      <Drawer.Content placement="right">
        <Drawer.Dialog className="bg-background w-full! max-w-none! gap-0 p-0 md:w-[min(42rem,calc(100vw-5rem))]!">
          <div className="border-border bg-surface flex shrink-0 items-center gap-1 border-b px-2 pt-[env(safe-area-inset-top)]">
            <Button variant="ghost" className="my-1.5 md:hidden" onPress={back}>
              <ArrowLeft />
              Назад
            </Button>
            {depth > 1 ? (
              <Button variant="ghost" className="my-1.5 max-md:hidden" onPress={back}>
                <ArrowLeft />
                Назад
              </Button>
            ) : null}
            {current ? (
              <Link
                to={`/${current.kind}s/${current.id}`}
                className="text-muted hover:text-foreground hover:bg-default ml-auto inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors pointer-coarse:h-11"
              >
                <Maximize2 className="size-4" aria-hidden />
                <span className="max-md:sr-only">Открыть страницу</span>
              </Link>
            ) : null}
            <Button
              isIconOnly
              variant="ghost"
              aria-label="Закрыть"
              className="my-1.5 max-md:hidden"
              onPress={close}
            >
              <X />
            </Button>
          </div>
          <Drawer.Body
            key={current ? `${current.kind}${current.id}` : ''}
            className="text-foreground m-0 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-4"
          >
            {current?.kind === 'invoice' ? (
              <InvoiceView id={current.id} Heading={Drawer.Heading} />
            ) : current?.kind === 'client' ? (
              <ClientView id={current.id} Heading={Drawer.Heading} />
            ) : null}
          </Drawer.Body>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}
