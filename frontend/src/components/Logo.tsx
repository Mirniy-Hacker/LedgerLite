export function Logo({ isMark, className = '' }: { isMark?: boolean; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 text-base font-semibold tracking-tight ${className}`}
    >
      <img src="/favicon.svg" alt="" className="size-8 shrink-0" />
      {isMark ? null : 'LedgerLite'}
    </span>
  )
}
