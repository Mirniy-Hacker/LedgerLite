import { Autocomplete, FieldError, Label, ListBox, SearchField } from '@heroui/react'
import { useState } from 'react'
import { useClients } from '@/api/queries'
import type { Client } from '@/api/types'
import { t } from '@/i18n'
import { clients as texts } from '@/i18n/messages/clients'
import { common } from '@/i18n/messages/common'
import { useDebounced } from '@/lib/hooks'

/** Searches on the server, so it works the same with ten clients or ten thousand. */
export function ClientPicker({
  value,
  onChange,
  manager,
  error,
}: {
  value: Pick<Client, 'id' | 'name'> | null
  onChange: (client: Client | null) => void
  manager: number | null
  error?: string
}) {
  const [search, setSearch] = useState('')
  const clients = useClients({ search: useDebounced(search).trim(), manager })
  const items = clients.data?.pages.flatMap((page) => page.results) ?? []

  return (
    <Autocomplete
      fullWidth
      allowsEmptyCollection
      placeholder={t(texts.selectClient)}
      value={value?.id ?? null}
      onChange={(key) => {
        const picked = items.find((client) => client.id === key)
        if (picked) onChange(picked)
        else if (key === null) onChange(null)
      }}
      isInvalid={!!error}
    >
      <Label>{t(common.client)}</Label>
      <Autocomplete.Trigger>
        {/* The chosen client may be missing from the current search results. */}
        <Autocomplete.Value>
          {({ defaultChildren }) => (value ? value.name : defaultChildren)}
        </Autocomplete.Value>
        <Autocomplete.Indicator />
      </Autocomplete.Trigger>
      <FieldError>{error}</FieldError>
      <Autocomplete.Popover>
        <Autocomplete.Filter inputValue={search} onInputChange={setSearch}>
          <SearchField autoFocus aria-label={t(texts.findClient)} variant="secondary">
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder={t(texts.pickerSearchBy)} />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
          <ListBox
            className="max-h-72 overflow-y-auto"
            items={items}
            renderEmptyState={() => (
              <p className="text-muted px-3 py-6 text-center text-sm">
                {t(clients.isFetching ? texts.searching : texts.notFound)}
              </p>
            )}
          >
            {(client) => (
              <ListBox.Item id={client.id} textValue={client.name}>
                {client.name}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            )}
          </ListBox>
          {clients.hasNextPage ? (
            <p className="text-muted px-3 pt-2 pb-1 text-sm">
              {t(texts.firstShown, { shown: items.length })}
            </p>
          ) : null}
        </Autocomplete.Filter>
      </Autocomplete.Popover>
    </Autocomplete>
  )
}
