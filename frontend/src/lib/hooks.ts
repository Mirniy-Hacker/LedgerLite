import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', notify)
      return () => list.removeEventListener('change', notify)
    },
    () => window.matchMedia(query).matches,
  )
}

export function useDebounced<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

/** Filters live in the URL: Back, refresh and shared links keep them. */
export function useParam(name: string): [string, (value: string) => void] {
  const [params, setParams] = useSearchParams()
  const set = (value: string) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value) next.set(name, value)
        else next.delete(name)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  return [params.get(name) ?? '', set]
}

export function useManagerParam(): [number | null, (value: number | null) => void] {
  const [raw, setRaw] = useParam('manager')
  const id = Number(raw)
  return [Number.isInteger(id) && id > 0 ? id : null, (value) => setRaw(value ? String(value) : '')]
}

/** A search field that types freely and settles into the URL. */
export function useSearchParam() {
  const [param, setParam] = useParam('q')
  const [text, setText] = useState(param)
  const debounced = useDebounced(text.trim())
  useEffect(() => {
    if (debounced !== param) setParam(debounced)
  }, [debounced]) // only typing drives the URL
  useEffect(() => {
    if (param !== debounced) setText(param)
  }, [param]) // Back and the section link drive the field
  return { text, setText, value: debounced }
}

/** At least a small tablet: tables instead of lists. */
export const useIsWide = () => useMediaQuery('(min-width: 768px)')

export type PeekKind = 'invoice' | 'client'
export const PEEK_KINDS: PeekKind[] = ['invoice', 'client']

/** The address of the same screen with a client or an invoice opened over it. */
export function peekSearch(search: string, kind: PeekKind, id: number) {
  const params = new URLSearchParams(search)
  for (const other of PEEK_KINDS) params.delete(other)
  params.set(kind, String(id))
  return `?${params}`
}

/**
 * Side panel state lives in the URL, so Back closes it, refresh keeps it, and the list
 * underneath is never left. `depth` counts the panels opened on top of the screen.
 */
export function usePeek() {
  const navigate = useNavigate()
  const { search, state } = useLocation()
  const depth: number = state?.peek ?? 0

  const open = useCallback(
    (kind: PeekKind, id: number) =>
      void navigate(peekSearch(search, kind, id), {
        state: { peek: depth + 1 },
        preventScrollReset: true,
      }),
    [navigate, search, depth],
  )
  const close = useCallback(() => {
    if (depth) return void navigate(-depth)
    const params = new URLSearchParams(search)
    for (const kind of PEEK_KINDS) params.delete(kind)
    void navigate(`?${params}`, { replace: true, preventScrollReset: true })
  }, [navigate, search, depth])

  return { open, close, depth }
}
