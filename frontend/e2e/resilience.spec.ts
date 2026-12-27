/** Bad connections, small screens and two people at once. Changes data, like flows. */
import { expect, test } from '@playwright/test'
import { api, expectNoCutControls, expectNoSidewaysScroll, panel, prepareInvoice, signIn } from './helpers'

test('a payment entered offline fails visibly and is never sent later', async ({ page }) => {
  await signIn(page, 'manager', 'ru')
  const invoice = await prepareInvoice(page, { amount: '1000.00', due: 10 })
  await page.goto(`/invoices/${invoice.id}`)
  await page.getByRole('main').getByRole('button', { name: 'Внести оплату' }).click()
  await page.getByLabel('Сумма оплаты').fill('500')
  await page.context().setOffline(true)
  await page.getByRole('dialog').getByRole('button', { name: 'Внести оплату' }).click()
  await expect(page.getByText(/Нет связи с сервером/)).toBeVisible()
  await page.context().setOffline(false)
  await page.waitForTimeout(1500)
  expect((await api(page, 'GET', `/invoices/${invoice.id}`)).body.paid_amount).toBe('0.00')

  await page.getByRole('dialog').getByRole('button', { name: 'Внести оплату' }).click()
  await expect(page.getByLabel('Сумма оплаты')).toBeHidden()
  expect((await api(page, 'GET', `/invoices/${invoice.id}`)).body.paid_amount).toBe('500.00')
})

test('a lost response does not duplicate an invoice', async ({ page }) => {
  await signIn(page, 'manager', 'ru')
  const { client } = await prepareInvoice(page, { amount: '10.00', due: 10 })
  await page.goto(`/clients/${client.id}`)
  await page.getByRole('main').getByRole('button', { name: 'Новый счёт' }).click()
  await page.getByLabel('За что счёт').fill('Без дублей')
  await page.getByLabel('Сумма').fill('777')
  await page.route(
    '**/api/invoices',
    async (route) => {
      await route.fetch()
      await route.abort()
    },
    { times: 1 },
  )
  const submit = page.getByRole('button', { name: 'Создать счёт' })
  await submit.click()
  await expect(page.getByText(/Нет связи с сервером/)).toBeVisible()
  await submit.click()
  await expect(page.getByRole('heading', { name: 'Без дублей' })).toBeVisible()
  expect((await api(page, 'GET', `/invoices?client=${client.id}`)).body.count).toBe(2)
})

test('editing one field keeps a colleague’s change to another', async ({ page }) => {
  await signIn(page, 'manager', 'ru')
  const invoice = await prepareInvoice(page, { amount: '1000.00', due: 10 })
  await page.goto(`/invoices/${invoice.id}`)
  await page.getByRole('button', { name: 'Действия со счётом' }).click()
  await page.getByRole('menuitem', { name: 'Изменить счёт' }).click()
  await page.getByLabel('За что счёт').fill('Новое название')
  await api(page, 'PATCH', `/invoices/${invoice.id}`, { amount: '1500.00' })
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByRole('heading', { name: 'Новое название' })).toBeVisible()
  expect((await api(page, 'GET', `/invoices/${invoice.id}`)).body.amount).toBe('1500.00')
})

test('Back closes an open form and stays on the page', async ({ page }) => {
  await signIn(page, 'manager', 'ru')
  await prepareInvoice(page, { amount: '100.00', due: 10 })
  await page.goto('/invoices')
  await page.getByRole('main').getByRole('link').first().click()
  await expect(panel(page).getByRole('heading').first()).toBeVisible()
  const url = page.url()
  await panel(page).getByRole('button', { name: 'Действия со счётом', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Изменить счёт' }).click()
  await expect(page.getByLabel('За что счёт')).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('За что счёт')).toBeHidden()
  expect(page.url()).toBe(url)
  await expect(panel(page)).toBeVisible()
  await page.goBack()
  await expect(panel(page)).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Счета', level: 1 })).toBeVisible()
})

test('the owner can change their mind about the client; errors are scrolled into view', async ({
  page,
}) => {
  await signIn(page, 'owner', 'ru')
  await page.setViewportSize({ width: 375, height: 553 })
  const all = (await api(page, 'GET', '/clients?page_size=100')).body.results
  const first = all.find((c: any) => c.manager.name.startsWith('Ирина'))
  const second = all.find((c: any) => c.manager.name.startsWith('Олег'))
  await page.getByRole('button', { name: 'Создать' }).filter({ visible: true }).click()
  await page.getByRole('menuitem', { name: 'Новый счёт' }).click()
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  await expect(page.getByText('Выберите клиента').last()).toBeInViewport()

  for (const client of [first, second]) {
    await page.getByRole('button', { name: /Клиент/ }).last().click()
    await page.getByPlaceholder('Название, телефон или почта').fill(client.name)
    await page.getByRole('option', { name: client.name }).click()
    await expect(
      panel(page).getByRole('button', { name: new RegExp(client.manager.name) }),
    ).toBeVisible()
  }
})

for (const width of [320, 768, 900]) {
  test(`every screen fits ${width}px`, async ({ page }) => {
    await signIn(page, 'owner', 'ru')
    await page.setViewportSize({ width, height: 800 })
    for (const path of ['/overview', '/debts', '/invoices', '/invoices/1', '/clients', '/clients/1']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expectNoSidewaysScroll(page)
      await expectNoCutControls(page)
    }
  })
}

test('the actions of a new invoice stay inside its card on every phone', async ({ page }) => {
  await signIn(page, 'owner', 'ru')
  const { body } = await api(page, 'GET', '/invoices?state=issued')
  const { id } = body.results[0]
  for (const width of [320, 360, 375, 393, 430]) {
    await page.setViewportSize({ width, height: 740 })
    for (const path of [`/invoices/${id}`, `/invoices?invoice=${id}`]) {
      await page.goto(path)
      await expect(page.getByRole('button', { name: 'Отметить отправку' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Отметить отправку' })).toBeInViewport({ ratio: 1 })
      await expectNoCutControls(page)
    }
  }
})
