import { Button, Dropdown, Header, Label } from '@heroui/react'
import { Globe } from 'lucide-react'
import { queryClient } from '@/api/queries'
import { getLanguage, LANGUAGES, type Language, setLanguage, t } from '@/i18n'
import { shell } from '@/i18n/messages/shell'

function change(next: Language) {
  setLanguage(next)
  // Refusals and the history of an invoice are worded by the server: ask for them again.
  void queryClient.invalidateQueries()
}

/** The languages as a part of any menu. Each one is named in itself, to be found by its
 *  speakers whatever is chosen now. */
export function LanguageSection({ onChange }: { onChange?: () => void }) {
  return (
    <Dropdown.Section
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[getLanguage()]}
      onSelectionChange={(keys) => {
        const [next] = keys as Set<Language>
        change(next)
        onChange?.()
      }}
    >
      <Header>{t(shell.language)}</Header>
      {LANGUAGES.map(({ id, name }) => (
        <Dropdown.Item key={id} id={id} textValue={name}>
          <Dropdown.ItemIndicator />
          <Label lang={id}>{name}</Label>
        </Dropdown.Item>
      ))}
    </Dropdown.Section>
  )
}

export function LanguageButton({ onChange }: { onChange?: () => void }) {
  const { name } = LANGUAGES.find(({ id }) => id === getLanguage())!
  return (
    <Dropdown>
      <Button variant="ghost" size="sm" aria-label={`${t(shell.language)}: ${name}`}>
        <Globe className="text-muted" />
        {name}
      </Button>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu aria-label={t(shell.language)}>
          <LanguageSection onChange={onChange} />
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}
