import { type RefCallback, useCallback, useEffect, useState, useSyncExternalStore } from 'react'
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

/** Room for the whole dashboard on one screen. */
export const useIsRoomy = () => useMediaQuery('(min-width: 1024px)')

/** Ultrawide monitors: more blocks side by side instead of longer lines. */
export const useIsUltrawide = () => useMediaQuery('(min-width: 2200px)')

/** The width of an element in rem, known before the first paint. */
export function useRoom(): [RefCallback<HTMLElement>, number] {
  const [room, setRoom] = useState(0)
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return
    const measure = () =>
      setRoom(node.clientWidth / parseFloat(getComputedStyle(document.documentElement).fontSize))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, room]
}

/** 21:9 and wider: a record is laid out in one more column without squeezing its tables. */
export const useIsPanoramic = () => useMediaQuery('(min-width: 3000px)')

/** How many rows of this height the element has room for; follows its size. */
export function useFittingRows(
  rowHeight: number,
  isElastic: boolean,
  fallback: number,
  /** Taken by a table head or a similar fixed part. */
  reserved = 0,
): [RefCallback<HTMLElement>, number] {
  const [count, setCount] = useState(fallback)
  const ref = useCallback(
    (node: HTMLElement | null) => {
      if (!node || !isElastic) return
      const observer = new ResizeObserver(([entry]) => {
        // Rows are sized in rem, and the root font is larger on large monitors.
        const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16
        setCount(
          Math.max(1, Math.floor((entry.contentRect.height / scale - reserved) / rowHeight)),
        )
      })
      observer.observe(node)
      return () => observer.disconnect()
    },
    [rowHeight, isElastic, reserved],
  )
  return [ref, isElastic ? count : fallback]
}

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
