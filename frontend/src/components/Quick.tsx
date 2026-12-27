import type { ReactNode } from 'react'
import { cx } from './bits'

/** Small preset buttons next to a field: one tap instead of typing. */
export function QuickPick({
  options,
}: {
  options: { label: ReactNode; isActive: boolean; onPick: () => void }[]
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option, index) => (
        <button
          key={index}
          type="button"
          aria-pressed={option.isActive}
          onClick={option.onPick}
          className={cx(
            'h-9 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition-colors pointer-coarse:h-11',
            option.isActive
              ? 'border-accent bg-success-tone-soft text-accent'
              : 'border-border text-neutral-tone hover:bg-surface-secondary',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
