import { Button, Dropdown, Label } from '@heroui/react'
import { Plus, ReceiptText, UserPlus } from 'lucide-react'
import { useActions } from '@/features/actions'

export function CreateMenu({ inBar }: { inBar?: boolean }) {
  const { createInvoice, createClient } = useActions()
  return (
    <Dropdown>
      {inBar ? (
        <Button isIconOnly aria-label="Создать" className="size-11 rounded-xl">
          <Plus className="size-6!" />
        </Button>
      ) : (
        <Button>
          <Plus />
          Создать
        </Button>
      )}
      <Dropdown.Popover placement={inBar ? 'top' : 'bottom end'}>
        <Dropdown.Menu
          aria-label="Создать"
          onAction={(key) => (key === 'invoice' ? createInvoice() : createClient())}
        >
          <Dropdown.Item id="invoice" textValue="Новый счёт">
            <ReceiptText />
            <Label>Новый счёт</Label>
          </Dropdown.Item>
          <Dropdown.Item id="client" textValue="Новый клиент">
            <UserPlus />
            <Label>Новый клиент</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}
