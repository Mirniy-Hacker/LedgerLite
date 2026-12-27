import { Autocomplete, FieldError, Label, ListBox, SearchField } from '@heroui/react'
import { useState } from 'react'
import { useClients } from '@/api/queries'
import type { Client } from '@/api/types'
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
      placeholder="Выберите клиента"
      value={value?.id ?? null}
      onChange={(key) => {
        const picked = items.find((client) => client.id === key)
        if (picked) onChange(picked)
        else if (key === null) onChange(null)
      }}
      isInvalid={!!error}
    >
      <Label>Клиент</Label>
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
          <SearchField autoFocus aria-label="Найти клиента" variant="secondary">
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Название, телефон или почта" />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
          <ListBox
            className="max-h-72 overflow-y-auto"
            items={items}
            renderEmptyState={() => (
              <p className="text-muted px-3 py-6 text-center text-sm">
                {clients.isFetching ? 'Ищем…' : 'Клиенты не найдены'}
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
              Показаны первые {items.length}. Уточните поиск.
            </p>
          ) : null}
        </Autocomplete.Filter>
      </Autocomplete.Popover>
    </Autocomplete>
  )
}
