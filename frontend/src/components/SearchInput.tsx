import { SearchField } from '@heroui/react'

export function SearchInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <SearchField fullWidth aria-label={label} value={value} onChange={onChange}>
      <SearchField.Group className="bg-surface min-h-11">
        <SearchField.SearchIcon />
        <SearchField.Input placeholder={label} className="text-base md:text-sm" />
        <SearchField.ClearButton />
      </SearchField.Group>
    </SearchField>
  )
}
