import { Button, Dropdown, Label } from '@heroui/react'
import { Plus, ReceiptText, UserPlus } from 'lucide-react'
import { t } from '@/i18n'
import { common } from '@/i18n/messages/common'
import { shell } from '@/i18n/messages/shell'
import { useActions } from '@/features/actions'

export function CreateMenu({ inBar }: { inBar?: boolean }) {
  const { createInvoice, createClient } = useActions()
  return (
    <Dropdown>
      {inBar ? (
        <Button isIconOnly aria-label={t(shell.create)} className="size-11 rounded-xl">
          <Plus className="size-6!" />
        </Button>
      ) : (
        <Button>
          <Plus />
          {t(shell.create)}
        </Button>
      )}
      <Dropdown.Popover placement={inBar ? 'top' : 'bottom end'}>
        <Dropdown.Menu
          aria-label={t(shell.create)}
          onAction={(key) => (key === 'invoice' ? createInvoice() : createClient())}
        >
          <Dropdown.Item id="invoice" textValue={t(common.newInvoice)}>
            <ReceiptText />
            <Label>{t(common.newInvoice)}</Label>
          </Dropdown.Item>
          <Dropdown.Item id="client" textValue={t(common.newClient)}>
            <UserPlus />
            <Label>{t(common.newClient)}</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}
