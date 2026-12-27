import { Button } from '@heroui/react'
import { Mail, Pencil, Phone, Plus, ReceiptText, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { useParams } from 'react-router'
import { ApiError } from '@/api/http'
import { useClient, useInvoices, useSession } from '@/api/queries'
import { BackLink } from '@/components/BackLink'
import { cx, EmptyNote, LoadError, Money, Panel, RowsSkeleton } from '@/components/bits'
import { InvoiceRow } from '@/components/InvoiceRow'
import { MoreButton } from '@/components/MoreButton'
import { useActions } from '@/features/actions'
import { toMinor } from '@/lib/money'
import { NotFoundPage } from './NotFoundPage'

function Contact({ icon: Icon, children }: { icon: typeof Phone; children: ReactNode }) {
  return (
    <li className="flex min-h-9 items-center gap-2.5 pointer-coarse:min-h-11">
      <Icon className="text-muted size-4 shrink-0" aria-hidden />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

export function ClientPage() {
  const id = Number(useParams().id)
  const client = useClient(id)
  const invoices = useInvoices({ client: id })
  const isOwner = useSession().data?.user?.role === 'owner'
  const { createInvoice, editClient } = useActions()

  if (client.error instanceof ApiError && client.error.status === 404) return <NotFoundPage />
  if (client.isError && !client.data) {
    return <LoadError error={client.error} retry={() => client.refetch()} />
  }

  const data = client.data
  const rows = invoices.data?.pages.flatMap((page) => page.results) ?? []
  const link = 'text-accent font-medium hover:underline underline-offset-4'

  return (
    <>
      <BackLink fallback="/clients">Назад</BackLink>
      {!data ? (
        <Panel>
          <RowsSkeleton rows={3} />
        </Panel>
      ) : (
        <Panel className="p-5 md:p-7">
          <div className="flex items-start justify-between gap-3">
            <h1 className="min-w-0 pt-1.5 text-2xl font-semibold tracking-tight">{data.name}</h1>
            <Button
              variant="ghost"
              isIconOnly
              aria-label="Изменить клиента"
              onPress={() => editClient(data)}
            >
              <Pencil className="size-5" strokeWidth={1.8} />
            </Button>
          </div>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div>
              <ul>
                {data.contact_person ? (
                  <Contact icon={UserRound}>{data.contact_person}</Contact>
                ) : null}
                {data.phone ? (
                  <Contact icon={Phone}>
                    <a className={link} href={`tel:${data.phone.replace(/[^\d+]/g, '')}`}>
                      {data.phone}
                    </a>
                  </Contact>
                ) : null}
                {data.email ? (
                  <Contact icon={Mail}>
                    <a className={link} href={`mailto:${data.email}`}>
                      {data.email}
                    </a>
                  </Contact>
                ) : null}
              </ul>
              {data.note ? (
                <p className="text-neutral-tone mt-2 text-sm whitespace-pre-line">{data.note}</p>
              ) : null}
              {isOwner ? (
                <p className="text-muted mt-3 text-sm">Ответственный: {data.manager.name}</p>
              ) : null}
            </div>
            <dl className="border-separator flex flex-wrap content-start gap-x-8 gap-y-4 border-t *:min-w-[calc(50%-1rem)] pt-5 md:border-t-0 md:border-l md:pt-1 md:pl-7">
              <div>
                <dt className="text-muted text-sm">Долг</dt>
                <dd className="mt-0.5 text-xl font-semibold">
                  <Money value={data.outstanding} />
                </dd>
              </div>
              <div>
                <dt className="text-muted text-sm">Просрочено</dt>
                <dd
                  className={cx(
                    'mt-0.5 text-xl font-semibold',
                    toMinor(data.overdue) > 0n && 'text-danger-tone',
                  )}
                >
                  <Money value={data.overdue} />
                </dd>
              </div>
            </dl>
          </div>
        </Panel>
      )}

      <div className="mt-7 mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Счета</h2>
        {data ? (
          <Button variant="secondary" onPress={() => createInvoice(data)}>
            <Plus className="size-4" />
            Новый счёт
          </Button>
        ) : null}
      </div>
      <Panel>
        {invoices.isPending ? (
          <RowsSkeleton rows={3} />
        ) : invoices.isError && !invoices.data ? (
          <LoadError error={invoices.error} retry={() => invoices.refetch()} />
        ) : rows.length ? (
          <ul className="divide-separator divide-y">
            {rows.map((invoice) => (
              <InvoiceRow key={invoice.id} invoice={invoice} heading="title" />
            ))}
          </ul>
        ) : (
          <EmptyNote icon={ReceiptText} title="Счетов пока нет">
            Создайте первый счёт для этого клиента.
          </EmptyNote>
        )}
      </Panel>
      <MoreButton query={invoices} />
    </>
  )
}
