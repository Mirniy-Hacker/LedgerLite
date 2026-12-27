import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

export type Role = 'manager' | 'owner'

export function password(role: Role) {
  const name = role === 'owner' ? 'DEMO_OWNER_PASSWORD' : 'DEMO_MANAGER_PASSWORD'
  const value = process.env[name]
  if (!value) throw new Error(`Set ${name} to run the end-to-end tests`)
  return value
}

export const authFile = (role: Role) => `test-results/.auth/${role}.json`

/** Continues the session saved by auth.setup.ts. */
export async function signIn(page: Page, role: Role) {
  const { cookies } = JSON.parse(readFileSync(authFile(role), 'utf8'))
  await page.context().addCookies(cookies)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Обзор' })).toBeVisible()
}

/** Calls the API directly with the page's session, the way an attacker with a login would. */
export async function api(page: Page, method: 'GET' | 'POST' | 'PATCH', path: string, data?: unknown) {
  const cookies = await page.context().cookies()
  const token = cookies.find((cookie) => cookie.name === 'csrftoken')?.value ?? ''
  const origin = new URL(page.url()).origin
  const response = await page.request.fetch(`/api${path}`, {
    method,
    data,
    headers: { 'X-CSRFToken': token, Referer: `${origin}/` },
  })
  return { status: response.status(), body: await response.json().catch(() => null) }
}

export function isoDay(offset: number) {
  const date = new Date(Date.now() + offset * 86_400_000)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' }).format(date)
}

export const unique = (prefix: string) => `${prefix} ${Date.now()}${Math.floor(Math.random() * 1000)}`

export async function expectNoSidewaysScroll(page: Page) {
  const width = page.viewportSize()!.width
  const content = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(content, `${page.url()} must fit ${width}px`).toBeLessThanOrEqual(width)
}

/** A card cuts off what sticks out of it, so the page itself does not get wider: look at
 *  the controls one by one. */
export async function expectNoCutControls(page: Page) {
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll('button, a, input, [role="tab"]')]
      .filter((element) => {
        const box = element.getBoundingClientRect()
        if (!box.width || !element.checkVisibility({ opacityProperty: true })) return false
        const frame = element.closest('section, footer, form, [role="dialog"], header')
        const limit = frame?.getBoundingClientRect() ?? { left: 0, right: innerWidth }
        return box.right > Math.min(limit.right, innerWidth) + 1 || box.left < Math.max(limit.left, 0) - 1
      })
      .map((element) => element.getAttribute('aria-label') ?? element.textContent),
  )
  expect(cut, `${page.url()} at ${page.viewportSize()!.width}px`).toEqual([])
}

/** The panel with a client or an invoice opened over the current screen. */
export const panel = (page: Page) => page.getByRole('dialog')

/** A line of a list: a table row on wide screens, a list item on phones. */
export const line = (page: Page, text: string) =>
  page.getByRole('main').locator('tr:visible, li:visible').filter({ hasText: text })

/** A client with one invoice, prepared through the API to keep UI tests focused. */
export async function prepareInvoice(page: Page, options: { amount: string; due: number }) {
  const client = await api(page, 'POST', '/clients', { name: unique('E2E клиент') })
  expect(client.status).toBe(201)
  const invoice = await api(page, 'POST', '/invoices', {
    client: client.body.id,
    title: 'E2E услуга',
    amount: options.amount,
    issued_on: isoDay(-60),
    due_on: isoDay(options.due),
    sent: true,
    idempotency_key: crypto.randomUUID(),
  })
  expect(invoice.status).toBe(201)
  return invoice.body
}
