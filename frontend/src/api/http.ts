import { getLanguage, t } from '@/i18n'
import { shell } from '@/i18n/messages/shell'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: Record<string, string>

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

function csrfToken() {
  const match = /(?:^|;\s*)csrftoken=([^;]+)/.exec(document.cookie)
  return match ? decodeURIComponent(match[1]) : ''
}

export type Query = Record<string, string | number | null | undefined>

export async function request<T>(
  method: 'GET' | 'POST' | 'PATCH',
  path: string,
  options: { body?: unknown; query?: Query; signal?: AbortSignal } = {},
): Promise<T> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== '' && value != null) params.set(key, String(value))
  }
  const search = params.size ? `?${params}` : ''

  let response: Response
  try {
    response = await fetch(`/api${path}${search}`, {
      method,
      signal: options.signal,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        // The server words its refusals in the language of the interface.
        'Accept-Language': getLanguage(),
        ...(method !== 'GET' && {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrfToken(),
        }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'network', t(shell.offline))
  }

  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.code ?? 'error',
      data?.message ?? t(shell.badResponse),
      data?.fields,
    )
  }
  return data as T
}
