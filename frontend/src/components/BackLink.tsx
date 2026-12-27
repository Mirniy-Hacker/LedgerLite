import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router'

/** Goes back to the list with its filters; falls back when opened from a direct link. */
export function BackLink({ fallback, children }: { fallback: string; children: string }) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback))}
      className="text-muted hover:text-foreground -ml-1 inline-flex h-12 md:h-14 cursor-pointer items-center gap-1.5 rounded-lg px-1 text-sm font-medium transition-colors"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {children}
    </button>
  )
}
