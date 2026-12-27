import { Spinner } from '@heroui/react'
import { createBrowserRouter, Navigate } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { useSession } from '@/api/queries'
import { AppShell } from '@/components/AppShell'
import { LoadError } from '@/components/bits'
import { ClientPage } from '@/pages/ClientPage'
import { ClientsPage } from '@/pages/ClientsPage'
import { DebtsPage } from '@/pages/DebtsPage'
import { InvoicePage } from '@/pages/InvoicePage'
import { InvoicesPage } from '@/pages/InvoicesPage'
import { LoginPage } from '@/pages/LoginPage'
import { CrashPage } from '@/pages/CrashPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OverviewPage } from '@/pages/OverviewPage'

const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <CrashPage />,
    children: [
      { path: '/', element: <Navigate to="/overview" replace /> },
      { path: '/overview', element: <OverviewPage /> },
      { path: '/debts', element: <DebtsPage /> },
      { path: '/invoices', element: <InvoicesPage /> },
      { path: '/invoices/:id', element: <InvoicePage /> },
      { path: '/clients', element: <ClientsPage /> },
      { path: '/clients/:id', element: <ClientPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export function App() {
  const session = useSession()
  if (session.isPending) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner size="lg" aria-label="Загрузка" />
      </div>
    )
  }
  if (session.isError && !session.data) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <LoadError error={session.error} retry={() => session.refetch()} />
      </div>
    )
  }
  // The requested address is kept while signing in.
  return session.data.user ? <RouterProvider router={router} /> : <LoginPage />
}
