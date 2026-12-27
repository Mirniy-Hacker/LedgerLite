/** Changes data: run against a local or disposable environment only. */
import { expect, test } from '@playwright/test'
import {
  api,
  expectNoSidewaysScroll,
  isoDay,
  line,
  panel,
  prepareInvoice,
  signIn,
  unique,
} from './helpers'

const money = (text: string) => new RegExp(text.replaceAll(' ', '\\s'))

test('client, invoice, partial payments up to fully paid', async ({ page }) => {
  await signIn(page, 'manager', 'ru')

  const name = unique('E2E Компания')
  await page.getByRole('button', { name: 'Создать' }).filter({ visible: true }).click()
  await page.getByRole('menuitem', { name: 'Новый клиент' }).click()
  await page.getByLabel('Компания или имя').fill(name)
  await page.getByRole('button', { name: 'Добавить клиента' }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()

  // The new client opens over the list, and the invoice over the client.
  const card = panel(page).filter({ hasText: /Счёт №|Сведения/ })
  const form = panel(page).filter({ has: page.getByLabel('Сумма оплаты') })
  await card.getByRole('button', { name: 'Новый счёт' }).click()
  await page.getByLabel('За что счёт').fill('Разработка')
  await page.getByLabel('Сумма').fill('1 000,50')
  await page.getByRole('button', { name: '30 дней' }).click()
  await page.getByRole('button', { name: 'Создать счёт' }).click()
  await expect(page.getByRole('heading', { name: 'Разработка' })).toBeVisible()
  await expect(card.getByText('Выставлен', { exact: true }).first()).toBeVisible()

  async function pay(amount: string) {
    await card.getByRole('button', { name: 'Внести оплату' }).click()
    await page.getByLabel('Сумма оплаты').fill(amount)
    await form.getByRole('button', { name: 'Внести оплату' }).click()
    await expect(page.getByLabel('Сумма оплаты')).toBeHidden()
  }

  await card.getByRole('button', { name: 'Внести оплату' }).click()
  await page.getByLabel('Сумма оплаты').fill('1000,51')
  await form.getByRole('button', { name: 'Внести оплату' }).click()
  await expect(page.getByText(/Больше остатка/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Сумма оплаты')).toBeHidden()

  await pay('400')
  await expect(card.getByText('Частично оплачен', { exact: true })).toBeVisible()
  await expect(card.getByText(money('600,50 ₴')).first()).toBeVisible()
  await pay('200,25')
  await expect(card.getByText(money('400,25 ₴')).first()).toBeVisible()
  await expectNoSidewaysScroll(page)
  await pay('400.25')
  await expect(card.getByText('Оплачено полностью')).toBeVisible()
  await expect(card.getByText('3 платежа')).toBeVisible()
  await expect(card.getByRole('button', { name: 'Внести оплату' })).toHaveCount(0)
})

test('a double tap records one payment, a similar one asks first', async ({ page }) => {
  await signIn(page, 'manager', 'ru')
  const invoice = await prepareInvoice(page, { amount: '900.00', due: 10 })
  await page.goto(`/invoices/${invoice.id}`)

  const open = page.getByRole('main').getByRole('button', { name: 'Внести оплату' })
  await open.click()
  await page.getByLabel('Сумма оплаты').fill('300')
  await page.getByRole('dialog').getByRole('button', { name: 'Внести оплату' }).dblclick()
  await expect(page.getByLabel('Сумма оплаты')).toBeHidden()
  expect((await api(page, 'GET', `/invoices/${invoice.id}`)).body.paid_amount).toBe('300.00')

  await open.click()
  await page.getByLabel('Сумма оплаты').fill('300')
  await page.getByRole('dialog').getByRole('button', { name: 'Внести оплату' }).click()
  await page.getByRole('button', { name: 'Да, внести ещё одну' }).click()
  await expect(page.getByLabel('Сумма оплаты')).toBeHidden()
  expect((await api(page, 'GET', `/invoices/${invoice.id}`)).body.paid_amount).toBe('600.00')
})

test('overdue days and a payment straight from the debts screen', async ({ page }) => {
  await signIn(page, 'manager', 'ru')
  const invoice = await prepareInvoice(page, { amount: '700.00', due: -5 })
  await page.goto('/debts')
  const row = line(page, `№ ${invoice.number}`)
  await expect(row.getByText('Просрочен на 5 дней').filter({ visible: true })).toBeVisible()
  await row.getByRole('button', { name: /Внести оплату/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Внести оплату' }).click()
  await expect(row).toHaveCount(0)
})

test('refund: refused to a manager everywhere, done by the owner', async ({ browser }) => {
  const [managerPage, ownerPage] = await Promise.all([browser.newPage(), browser.newPage()])
  await Promise.all([signIn(managerPage, 'manager', 'ru'), signIn(ownerPage, 'owner', 'ru')])
  const invoice = await prepareInvoice(managerPage, { amount: '500.00', due: -3 })
  const paid = await api(managerPage, 'POST', `/invoices/${invoice.id}/payments`, {
    amount: '200.00',
    paid_on: isoDay(0),
    idempotency_key: crypto.randomUUID(),
  })
  expect(paid.status).toBe(201)

  await managerPage.goto(`/invoices/${invoice.id}`)
  await managerPage.getByRole('button', { name: 'Действия со счётом' }).click()
  await expect(managerPage.getByRole('menuitem', { name: 'Изменить счёт' })).toBeVisible()
  await expect(managerPage.getByRole('menuitem', { name: 'Оформить возврат' })).toHaveCount(0)
  const body = { status: 'refunded', comment: 'в обход интерфейса' }
  expect((await api(managerPage, 'POST', `/invoices/${invoice.id}/status`, body)).status).toBe(403)
  expect((await api(managerPage, 'PATCH', `/invoices/${invoice.id}`, body)).status).toBe(400)

  await ownerPage.goto(`/invoices/${invoice.id}`)
  await ownerPage.getByRole('button', { name: 'Действия со счётом' }).click()
  await ownerPage.getByRole('menuitem', { name: 'Оформить возврат' }).click()
  await ownerPage.getByLabel('Причина').fill('Клиент отказался')
  await ownerPage.getByRole('button', { name: /Оформить возврат на/ }).click()
  const main = ownerPage.getByRole('main')
  await expect(main.getByText('Возврат', { exact: true })).toBeVisible()
  await expect(main.getByText('1 платёж')).toBeVisible()
  const debts = await api(ownerPage, 'GET', '/debts')
  const ids = debts.body.clients.flatMap((row: any) => row.invoices.map((i: any) => i.id))
  expect(ids).not.toContain(invoice.id)
})

test('the history of an invoice changes language together with the screen', async ({ page }) => {
  await signIn(page, 'manager', 'uk')
  const invoice = await prepareInvoice(page, { amount: '1000.00', due: 10 })
  await api(page, 'PATCH', `/invoices/${invoice.id}`, { amount: '1500.00' })
  await page.setViewportSize({ width: 1280, height: 860 })
  await page.goto(`/invoices/${invoice.id}`)
  await expect(page.getByText(money('сума: 1 000,00 → 1 500,00'))).toBeVisible()
  await page.getByRole('button', { name: /Менеджер/ }).filter({ visible: true }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(page.getByText('amount: 1,000.00 → 1,500.00')).toBeVisible()
})
