import { Drawer, Modal } from '@heroui/react'
import { type ReactNode, useEffect } from 'react'
import { useBlocker } from 'react-router'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { useMediaQuery } from '@/lib/hooks'

interface Props {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** Mounted anew each time it opens, so forms always start clean. */
  children: ReactNode
}

/** The phone's Back gesture closes the form instead of leaving the page behind it. */
function CloseOnBack({ onBack }: { onBack: () => void }) {
  const blocker = useBlocker(({ historyAction }) => historyAction === 'POP')
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    blocker.reset()
    onBack()
  }, [blocker, onBack])
  return null
}

/** A bottom sheet under the thumb on phones, a centred dialog on larger screens. */
export function FormSheet({ isOpen, onOpenChange, title, children }: Props) {
  const isWide = useMediaQuery('(min-width: 640px)')

  const closeOnBack = isOpen ? <CloseOnBack onBack={() => onOpenChange(false)} /> : null

  if (isWide) {
    return (
      <>
        {closeOnBack}
        <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
          <Modal.Container placement="center" size="md">
            <Modal.Dialog>
              <Modal.CloseTrigger aria-label={t(common.close)} />
              <Modal.Header>
                <Modal.Heading className="text-lg font-semibold">{title}</Modal.Heading>
              </Modal.Header>
              <Modal.Body className="text-foreground p-1">{children}</Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </>
    )
  }

  // Drawer rather than HeroUI's Sheet: the latter scrolls into place, and focusing
  // a field while it opens leaves the form half off the screen.
  return (
    <>
      {closeOnBack}
      <Drawer.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
        <Drawer.Content placement="bottom">
          <Drawer.Dialog className="max-h-[calc(var(--visual-viewport-height,100dvh)-2.5rem)]">
            <Drawer.Handle />
            <Drawer.CloseTrigger aria-label={t(common.close)} />
            <Drawer.Header>
              <Drawer.Heading className="text-xl font-semibold">{title}</Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body className="text-foreground pb-[max(1rem,env(safe-area-inset-bottom))]">
              {children}
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </>
  )
}
