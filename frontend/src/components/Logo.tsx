export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-semibold tracking-tight ${className}`}>
      <img src="/favicon.svg" alt="" className="size-8" />
      LedgerLite
    </span>
  )
}
