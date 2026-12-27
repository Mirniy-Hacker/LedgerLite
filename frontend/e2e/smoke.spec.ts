/** Read-only checks, safe to run against the public demo. */
import { expect, test } from '@playwright/test'
import { api, expectNoSidewaysScroll, panel, signIn } from './helpers'

for (const role of ['manager', 'owner'] as const) {
  test(`${role}: every screen opens and fits the viewport`, async ({ page }) => {
    const problems: string[] = []
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))

    await signIn(page, role, 'ru')
    await expect(page.getByText(/^Динамика/)).toBeVisible()
    await expect(page.getByText('Менеджеры', { exact: true })).toHaveCount(role === 'owner' ? 1 : 0)
    await expectNoSidewaysScroll(page)

    await page.getByRole('link', { name: /^(Задолженности|Долги)$/ }).click()
    await expect(page.getByText('Общий долг')).toBeVisible()
    await expectNoSidewaysScroll(page)

    await page.getByRole('button', { name: /Внести оплату по счёту/ }).first().click()
    await expect(page.getByLabel('Сумма оплаты')).toBeVisible()
    await expectNoSidewaysScroll(page)
    await page.keyboard.press('Escape')
    await expect(page.getByLabel('Сумма оплаты')).toBeHidden()

    for (const section of ['Счета', 'Клиенты']) {
      await page.getByRole('link', { name: section, exact: true }).click()
      await expect(page.getByRole('heading', { name: section, level: 1 })).toBeVisible()
      await expectNoSidewaysScroll(page)
      await page.getByRole('main').getByRole('link').first().click()
      await expect(panel(page).getByRole('heading').first()).toBeVisible()
      await panel(page).getByRole('link', { name: 'Открыть страницу' }).click()
      await expect(page.getByRole('button', { name: 'Назад' })).toBeVisible()
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
      await expectNoSidewaysScroll(page)
    }
    expect(problems).toEqual([])
  })
}

test('a manager sees only their own part of the owner’s figures', async ({ browser }) => {
  const [managerPage, ownerPage] = await Promise.all([browser.newPage(), browser.newPage()])
  await Promise.all([signIn(managerPage, 'manager', 'ru'), signIn(ownerPage, 'owner', 'ru')])

  const me = (await api(managerPage, 'GET', '/auth/session')).body.user.id
  const own = (await api(managerPage, 'GET', '/debts')).body
  const all = (await api(ownerPage, 'GET', '/debts')).body
  expect(own.clients.every((row: any) => row.manager.id === me)).toBe(true)
  expect(own.clients.length).toBeLessThan(all.clients.length)
  await expect(managerPage.getByRole('button', { name: /Все менеджеры/ })).toHaveCount(0)

  const figures = (await api(managerPage, 'GET', '/analytics')).body
  // Not even an empty key hints at the team, and nobody else's name or client is there.
  expect(figures).not.toHaveProperty('managers')
  const colleagues = (await api(ownerPage, 'GET', '/analytics')).body.managers
    .map((row: any) => row.manager)
    .filter((manager: any) => manager.id !== me)
  expect(colleagues.length).toBeGreaterThan(0)
  for (const { id, name } of colleagues) {
    const answer = await api(managerPage, 'GET', `/analytics?manager=${id}`)
    expect(answer.body.debt.outstanding).toBe('0.00')
    expect(answer.body.received.count).toBe(0)
    expect(JSON.stringify([figures, own, answer.body])).not.toContain(name)
  }
  expect(figures.debt.outstanding).toBe(own.summary.outstanding)

  const foreign = all.clients.find((row: any) => row.manager.id !== me)
  const invoiceId = foreign.invoices[0].id
  expect((await api(managerPage, 'GET', `/invoices/${invoiceId}`)).status).toBe(404)
  expect((await api(managerPage, 'GET', `/clients/${foreign.client.id}`)).status).toBe(404)
  await managerPage.goto(`/invoices/${invoiceId}`)
  await expect(managerPage.getByText('Здесь ничего нет')).toBeVisible()
})

test('the API is closed without a session', async ({ request }) => {
  for (const path of ['/clients', '/invoices', '/debts', '/managers', '/analytics']) {
    expect((await request.get(`/api${path}`)).status()).toBe(401)
  }
})
