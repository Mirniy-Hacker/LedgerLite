import { I18nProvider, Toast } from '@heroui/react'
import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { useSession } from '@/api/queries'
import { AppShell } from '@/components/AppShell'
import { LoadError } from '@/components/bits'
import { Splash } from '@/components/Splash'
import { getLocale, useLanguage } from '@/i18n'
import { ClientPage } from '@/pages/ClientPage'
import { ClientsPage } from '@/pages/ClientsPage'
import { DebtsPage } from '@/pages/DebtsPage'
import { InvoicePage } from '@/pages/InvoicePage'
import { InvoicesPage } from '@/pages/InvoicesPage'
import { LoginPage } from '@/pages/LoginPage'
import { CrashPage } from '@/pages/CrashPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OverviewPage } from '@/pages/OverviewPage'

/** The router keeps its elements for good, so a change of language has to reach each one. */
function Localized({ screen: Screen }: { screen: ComponentType }) {
  useLanguage()
  return <Screen />
}

const router = createBrowserRouter([
  {
    element: <Localized screen={AppShell} />,
    errorElement: <Localized screen={CrashPage} />,
    children: [
      { path: '/', element: <Navigate to="/overview" replace /> },
      { path: '/overview', element: <Localized screen={OverviewPage} /> },
      { path: '/debts', element: <Localized screen={DebtsPage} /> },
      { path: '/invoices', element: <Localized screen={InvoicesPage} /> },
      { path: '/invoices/:id', element: <Localized screen={InvoicePage} /> },
      { path: '/clients', element: <Localized screen={ClientsPage} /> },
      { path: '/clients/:id', element: <Localized screen={ClientPage} /> },
      { path: '*', element: <Localized screen={NotFoundPage} /> },
    ],
  },
])

function Screen() {
  const session = useSession()
  if (session.isPending) {
    return <Splash />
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

export function App() {
  useLanguage()
  return (
    <I18nProvider locale={getLocale()}>
      <Screen />
      <Toast.Provider placement="top" />
    </I18nProvider>
  )
}
