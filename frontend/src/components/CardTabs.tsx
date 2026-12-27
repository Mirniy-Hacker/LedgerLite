import { Tabs } from '@heroui/react'
import { motion } from 'motion/react'
import { type ReactNode, useState } from 'react'
import { cx, Panel, PanelHeader } from './bits'

export interface CardTab {
  id: string
  label: string
  count?: number
  /** Belongs to this tab only: a legend, a link to the full list. */
  aside?: ReactNode
  content: ReactNode
}

/** Several views of one subject in the same place, instead of one under another. */
export function TabbedViews({
  name,
  label,
  tabs,
  panelClassName,
}: {
  /** Set to remember the chosen tab for as long as the browser tab lives. */
  name?: string
  label: string
  tabs: CardTab[]
  panelClassName?: string
}) {
  const key = name && `tab:${name}`
  const [id, setId] = useState(() => (key && sessionStorage.getItem(key)) || '')
  const current = tabs.find((tab) => tab.id === id) ?? tabs[0]
  return (
    <Tabs
      className="flex h-full min-h-0 flex-1 flex-col gap-0"
      selectedKey={current.id}
      onSelectionChange={(next) => {
        if (key) sessionStorage.setItem(key, String(next))
        setId(String(next))
      }}
    >
      <header className="flex min-h-13 shrink-0 items-center justify-between gap-3 px-3 py-2 md:px-4">
        <Tabs.ListContainer className="min-w-0">
          <Tabs.List aria-label={label}>
            {tabs.map((tab) => (
              <Tabs.Tab key={tab.id} id={tab.id}>
                {tab.label}
                {tab.count ? (
                  <span className="ml-1.5 text-xs tabular-nums opacity-70">{tab.count}</span>
                ) : null}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
        {current.aside}
      </header>
      {tabs.map((tab) => (
        <Tabs.Panel
          key={tab.id}
          id={tab.id}
          className={cx('mt-0 min-h-0 flex-1 p-0', panelClassName)}
        >
          {/* From above: growing downwards would flash a scrollbar. */}
          <motion.div
            className="h-full"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            {tab.content}
          </motion.div>
        </Tabs.Panel>
      ))}
    </Tabs>
  )
}

/** The same views as a card; a single one needs no switcher, only a title. */
export function CardTabs({
  className,
  ...props
}: {
  name?: string
  label: string
  tabs: CardTab[]
  className?: string
}) {
  const [only, ...others] = props.tabs
  return (
    <Panel className={cx('flex min-h-0 min-w-0 flex-col', className)}>
      {others.length ? (
        <TabbedViews {...props} />
      ) : (
        <>
          <PanelHeader title={only.label} note={only.count || undefined}>
            {only.aside}
          </PanelHeader>
          <div className="min-h-0 flex-1">{only.content}</div>
        </>
      )}
    </Panel>
  )
}
