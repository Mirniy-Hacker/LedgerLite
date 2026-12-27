import { Button } from '@heroui/react'
import { CircleCheckBig, Phone, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { useDebts, useSession } from '@/api/queries'
import type { AgingCode, DebtRow } from '@/api/types'
import { AgingBar } from '@/components/AgingBar'
import { cx, EmptyNote, LoadError, Money, PageHeader, Panel, RowsSkeleton } from '@/components/bits'
import { InvoiceRow } from '@/components/InvoiceRow'
import { ManagerFilter } from '@/components/ManagerFilter'
import { plural } from '@/lib/dates'
import { useManagerParam, useParam } from '@/lib/hooks'
import { AGING, agingOf } from '@/lib/labels'

function DebtorGroup({ row, showManager }: { row: DebtRow; showManager: boolean }) {
  const { client } = row
  return (
    <Panel>
      <header className="flex items-center gap-2 px-4 pt-4 pb-2 lg:px-5">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">
            <Link to={`/clients/${client.id}`} className="hover:text-accent transition-colors">
              {client.name}
            </Link>
          </h2>
          <p className="text-muted truncate text-sm">
            {[client.contact_person, showManager && `ведёт ${row.manager.name}`]
              .filter(Boolean)
              .join(' · ') || client.phone}
          </p>
        </div>
        {row.invoices.length > 1 ? (
          <p className="shrink-0 text-right text-sm">
            <span className="text-muted block">Всего</span>
            <Money value={row.outstanding} className="font-semibold" />
          </p>
        ) : null}
        {client.phone ? (
          <a
            href={`tel:${client.phone.replace(/[^\d+]/g, '')}`}
            aria-label={`Позвонить: ${client.name}, ${client.phone}`}
            className="text-neutral-tone hover:bg-surface-secondary -mr-2 grid size-11 shrink-0 place-items-center rounded-full transition-colors"
          >
            <Phone className="size-5" strokeWidth={1.8} />
          </a>
        ) : null}
      </header>
      <ul className="divide-separator divide-y">
        {row.invoices.map((invoice) => (
          <InvoiceRow key={invoice.id} invoice={invoice} heading="title" hideStatus />
        ))}
      </ul>
    </Panel>
  )
}

export function DebtsPage() {
  const isOwner = useSession().data?.user?.role === 'owner'
  const [manager, setManager] = useManagerParam()
  const [ageParam, setAge] = useParam('age')
  const age = ageParam in AGING ? (ageParam as AgingCode) : null
  const debts = useDebts(manager)

  const summary = debts.data?.summary
  const rows = (debts.data?.clients ?? [])
    .map((row) => ({
      ...row,
      invoices: age ? row.invoices.filter((i) => agingOf(i.days_overdue) === age) : row.invoices,
    }))
    .filter((row) => row.invoices.length > 0)

  return (
    <>
      <PageHeader
        title="Задолженности"
        action={
          <ManagerFilter value={manager} onChange={setManager} className="hidden w-56 md:block" />
        }
      >
        <ManagerFilter value={manager} onChange={setManager} className="mt-2 md:hidden" />
      </PageHeader>

      {debts.isError && !debts.data ? (
        <Panel>
          <LoadError error={debts.error} retry={() => debts.refetch()} />
        </Panel>
      ) : !summary ? (
        <>
          <div className="bg-panel mb-5 h-72 rounded-3xl md:h-56" />
          <Panel>
            <RowsSkeleton />
          </Panel>
        </>
      ) : (
        <div className={cx('transition-opacity', debts.isPlaceholderData && 'opacity-60')}>
          <section
            aria-label="Общие показатели"
            className="bg-panel mb-5 rounded-3xl p-5 text-white md:p-7"
          >
            <div className="lg:flex lg:flex-wrap lg:items-end lg:justify-between lg:gap-x-8 lg:gap-y-5">
              <div>
                <p className="text-panel-muted text-sm">Клиенты должны</p>
                <Money
                  value={summary.outstanding}
                  className="mt-1 block text-[clamp(1.75rem,9.5vw,2.5rem)] leading-none proportional-nums font-semibold tracking-tight lg:text-5xl"
                />
              </div>
              <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-4 *:min-w-[calc(50%-1rem)] lg:mt-0 lg:gap-x-10 lg:*:min-w-0">
                <div>
                  <dt className="text-panel-muted text-sm">Просрочено</dt>
                  <dd className="mt-0.5 text-lg font-semibold">
                    <Money value={summary.overdue} />
                  </dd>
                  <dd className="text-panel-muted text-[0.8125rem]">
                    {summary.overdue_clients_count} из{' '}
                    {plural(summary.clients_count, 'клиента', 'клиентов', 'клиентов')}
                  </dd>
                </div>
                <div>
                  <dt className="text-panel-muted text-sm">Поступило</dt>
                  <dd className="mt-0.5 text-lg font-semibold">
                    <Money value={summary.received_this_month} />
                  </dd>
                  <dd className="text-panel-muted text-[0.8125rem]">с начала месяца</dd>
                </div>
              </dl>
            </div>
            <div className="mt-6">
              <AgingBar summary={summary} selected={age} onSelect={(code) => setAge(code ?? '')} />
            </div>
          </section>

          {age ? (
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm">
                Показаны счета: <b className="font-semibold">{AGING[age].label.toLowerCase()}</b>
              </p>
              <Button size="sm" variant="ghost" onPress={() => setAge('')}>
                <X className="size-4" />
                Сбросить
              </Button>
            </div>
          ) : null}

          {rows.length ? (
            <div className="grid grid-cols-1 gap-3">
              <AnimatePresence initial={false} mode="popLayout">
                {rows.map((row) => (
                  <motion.div
                    key={row.client.id}
                    layout="position"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                  >
                    <DebtorGroup row={row} showManager={isOwner && !manager} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <Panel>
              <EmptyNote icon={CircleCheckBig} title="Долгов нет">
                {age
                  ? 'В этой группе не осталось неоплаченных счетов.'
                  : 'Все выставленные счета оплачены.'}
              </EmptyNote>
            </Panel>
          )}
        </div>
      )}
    </>
  )
}
