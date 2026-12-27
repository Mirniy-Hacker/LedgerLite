import { useEffect, useState, useSyncExternalStore } from 'react'
import { useSearchParams } from 'react-router'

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
      { replace: true },
    )
  return [params.get(name) ?? '', set]
}

export function useManagerParam(): [number | null, (value: number | null) => void] {
  const [raw, setRaw] = useParam('manager')
  const id = Number(raw)
  return [Number.isInteger(id) && id > 0 ? id : null, (value) => setRaw(value ? String(value) : '')]
}
