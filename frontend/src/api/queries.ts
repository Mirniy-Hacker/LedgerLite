import {
  keepPreviousData,
  MutationCache,
  QueryCache,
  QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { ApiError, request } from './http'
import type {
  Analytics,
  Client,
  DebtsReport,
  Invoice,
  InvoiceDetail,
  InvoiceState,
  InvoiceStatus,
  Manager,
  Page,
  PaymentMethod,
  Session,
} from './types'

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleAuthError }),
  mutationCache: new MutationCache({ onError: handleAuthError }),
  defaultOptions: {
    // Offline work must fail visibly. By default a payment entered without a signal
    // would wait silently and be sent later, when it may already be entered again.
    mutations: { networkMode: 'always' },
    queries: {
      networkMode: 'always',
      refetchOnReconnect: true,
      staleTime: 15_000,
      retry: (count, error) =>
        count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

/** An expired session anywhere sends the person back to the login screen. */
function handleAuthError(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    queryClient.setQueryData<Session>(['session'], (old) => (old ? { ...old, user: null } : old))
  }
}

// --- Session ---------------------------------------------------------------

/** Never show one person's cached data to the next one. The session entry itself is
 *  replaced, not removed: mounted components stay subscribed to it. */
function switchSession(session: Session) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' })
  queryClient.setQueryData(['session'], session)
}

export function useSession() {
  return useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const fresh = await request<Session>('GET', '/auth/session')
      const known = queryClient.getQueryData<Session>(['session'])?.user
      // Someone else signed in from another tab: start over with their data only.
      if (known && fresh.user && known.id !== fresh.user.id) window.location.reload()
      return fresh
    },
    staleTime: Infinity,
    refetchOnWindowFocus: 'always',
  })
}

export function useLogin() {
  return useMutation({
    mutationFn: (body: { username: string; password: string }) =>
      request<Session>('POST', '/auth/login', { body }),
    onSuccess: switchSession,
  })
}

export function useLogout() {
  return useMutation({
    mutationFn: () => request<void>('POST', '/auth/logout'),
    onSuccess: () => {
      const session = queryClient.getQueryData<Session>(['session'])
      switchSession({ currency: session?.currency ?? 'UAH', user: null })
    },
  })
}

// --- Reading ---------------------------------------------------------------

export function useManagers(enabled = true) {
  return useQuery({
    queryKey: ['managers'],
    queryFn: () => request<Manager[]>('GET', '/managers'),
    staleTime: 5 * 60_000,
    enabled,
  })
}

export function useDebts(manager: number | null) {
  return useQuery({
    queryKey: ['debts', { manager }],
    queryFn: ({ signal }) => request<DebtsReport>('GET', '/debts', { query: { manager }, signal }),
    placeholderData: keepPreviousData,
  })
}

export type Period = 3 | 6 | 12

export function useAnalytics(filters: { months: Period; manager?: number | null; client?: number }) {
  return useQuery({
    queryKey: ['analytics', filters],
    queryFn: ({ signal }) =>
      request<Analytics>('GET', '/analytics', { query: { ...filters }, signal }),
    placeholderData: filters.client ? undefined : keepPreviousData,
  })
}

function usePages<T>(path: string, filters: Record<string, string | number | null | undefined>) {
  return useInfiniteQuery({
    queryKey: [path.slice(1), 'list', filters],
    queryFn: ({ pageParam, signal }) =>
      request<Page<T>>('GET', path, { query: { ...filters, page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
    placeholderData: keepPreviousData,
  })
}

export function useClients(filters: {
  search?: string
  manager?: number | null
  ordering?: string
}) {
  return usePages<Client>('/clients', filters)
}

export function useInvoices(filters: {
  search?: string
  manager?: number | null
  client?: number
  state?: InvoiceState
  ordering?: string
  page_size?: number
}) {
  return usePages<Invoice>('/invoices', filters)
}

export function useClient(id: number) {
  return useQuery({
    queryKey: ['clients', 'detail', id],
    queryFn: ({ signal }) => request<Client>('GET', `/clients/${id}`, { signal }),
  })
}

export function useInvoice(id: number) {
  return useQuery({
    queryKey: ['invoices', 'detail', id],
    queryFn: ({ signal }) => request<InvoiceDetail>('GET', `/invoices/${id}`, { signal }),
  })
}

// --- Writing ---------------------------------------------------------------

/** Money changes ripple through every screen, so all figures are refetched. */
function useWrite<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => {
      for (const key of ['debts', 'clients', 'invoices', 'analytics']) {
        void client.invalidateQueries({ queryKey: [key] })
      }
    },
  })
}

export interface ClientInput {
  name: string
  contact_person: string
  phone: string
  email: string
  note: string
  manager?: number
}

export function useSaveClient(id?: number) {
  return useWrite((body: Partial<ClientInput>) =>
    id
      ? request<Client>('PATCH', `/clients/${id}`, { body })
      : request<Client>('POST', '/clients', { body }),
  )
}

export interface InvoiceInput {
  client?: number
  manager?: number
  title: string
  amount: string
  issued_on: string
  due_on: string
  sent?: boolean
  idempotency_key?: string
}

export function useSaveInvoice(id?: number) {
  return useWrite((body: Partial<InvoiceInput>) =>
    id
      ? request<InvoiceDetail>('PATCH', `/invoices/${id}`, { body })
      : request<InvoiceDetail>('POST', '/invoices', { body }),
  )
}

export interface PaymentInput {
  amount: string
  paid_on: string
  method: PaymentMethod
  note: string
  idempotency_key: string
  allow_similar?: boolean
}

export function useAddPayment(invoiceId: number) {
  return useWrite((body: PaymentInput) =>
    request<InvoiceDetail>('POST', `/invoices/${invoiceId}/payments`, { body }),
  )
}

export function useVoidPayment() {
  return useWrite(({ id, reason }: { id: number; reason: string }) =>
    request<InvoiceDetail>('POST', `/payments/${id}/void`, { body: { reason } }),
  )
}

export function useSetStatus() {
  return useWrite(({ id, ...body }: { id: number; status: InvoiceStatus; comment?: string }) =>
    request<InvoiceDetail>('POST', `/invoices/${id}/status`, { body }),
  )
}

export function useCancelRefund() {
  return useWrite((id: number) =>
    request<InvoiceDetail>('POST', `/invoices/${id}/cancel-refund`, { body: {} }),
  )
}
