/** Menus, panels, filters and table geometry. Read-only, like smoke. */
import { expect, test } from '@playwright/test'
import { panel, signIn } from './helpers'

test('a panel opens over the list and leaves filters and position alone', async ({ page }) => {
  await signIn(page, 'owner', 'ru')
  await page.goto('/invoices?sort=-balance')
  const names = page.getByRole('main').getByRole('link')
  await expect(names.nth(9)).toBeVisible()
  await names.nth(9).scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, 120))
  await page.waitForTimeout(200)
  const position = await page.evaluate(() => window.scrollY)
  expect(position).toBeGreaterThan(0)

  await names.nth(9).click()
  await expect(panel(page).getByRole('heading').first()).toBeVisible()
  await panel(page).locator('a[href*="client="]').first().click()
  await expect(page).toHaveURL(/sort=-balance&client=\d+/)
  await page.goBack()
  await page.goBack()
  await expect(panel(page)).toHaveCount(0)
  await expect(page).toHaveURL(/\/invoices\?sort=-balance$/)
  expect(await page.evaluate(() => window.scrollY)).toBe(position)

  // Another section and back: the same sorting, the same place.
  await page.getByRole('link', { name: 'Клиенты', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Клиенты', level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Счета', exact: true }).click()
  await expect(page).toHaveURL(/\/invoices\?sort=-balance$/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(position)
})

test('filters live in one menu and can be reset', async ({ page }) => {
  await signIn(page, 'owner', 'ru')
  await page.goto('/invoices?state=paid')
  const count = async () => page.getByRole('main').locator('tbody tr, li').count()
  await expect.poll(count).toBeGreaterThan(0)
  const paid = await count()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Фильтры, выбрано: 1' }).click()
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/invoices$/)
  await expect.poll(count).toBeGreaterThan(paid)
})

test('the right mouse button offers the actions of a row', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'needs a mouse')
  await signIn(page, 'manager', 'ru')
  await page.goto('/invoices?state=overdue')
  await page.locator('tbody tr').first().click({ button: 'right', position: { x: 300, y: 20 } })
  await expect(page.getByRole('menuitem', { name: 'Посмотреть клиента' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Оформить возврат' })).toHaveCount(0)
  await page.getByRole('menuitem', { name: 'Внести оплату' }).click()
  await expect(page.getByLabel('Сумма оплаты')).toBeVisible()
})

test('columns stay aligned whether or not a row can be paid', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'tables are for wide screens')
  await signIn(page, 'owner', 'ru')
  for (const width of [768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/invoices')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    const edges = await page.locator('tbody tr').evaluateAll((rows) => {
      const right = (element: Element) => Math.round(element.getBoundingClientRect().right)
      return rows.map((row) => {
        const buttons = row.querySelectorAll('button')
        return {
          canPay: buttons.length > 1,
          edges: [...row.children, buttons[buttons.length - 1]].map(right).join(),
        }
      })
    })
    expect(new Set(edges.map((row) => row.canPay)).size).toBe(2)
    expect(new Set(edges.map((row) => row.edges)).size).toBe(1)
  }
})

test('the sidebar collapses to icons and stays that way', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'phones have a bottom bar')
  await signIn(page, 'manager', 'ru')
  const width = () => page.locator('aside').evaluate((element) => element.clientWidth)
  await page.getByRole('button', { name: 'Свернуть панель' }).click()
  await expect.poll(width).toBeLessThan(70)
  await page.reload()
  await expect(page.getByRole('link', { name: 'Счета', exact: true })).toBeVisible()
  expect(await width()).toBeLessThan(70)
})

test('the overview fits one desktop screen, whatever its height', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'phones scroll a little')
  await signIn(page, 'owner', 'ru')
  for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080], [3440, 1440], [1366, 640]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/overview')
    await expect(page.getByText('Последние оплаты')).toBeVisible()
    await expect(page.getByRole('main').getByRole('button', { name: /Внести оплату/ }).first()).toBeVisible()
    const { content, clipped } = await page.evaluate(() => ({
      content: document.documentElement.scrollHeight,
      // Rows cut in half by the bottom of their card.
      clipped: [...document.querySelectorAll('main section li, main section tr')].filter((row) => {
        const card = row.closest('section')!.getBoundingClientRect()
        return row.getBoundingClientRect().bottom > card.bottom + 1
      }).length,
    }))
    expect(content, `${width}×${height}`).toBeLessThanOrEqual(height)
    expect(clipped, `${width}×${height}`).toBe(0)
  }
})

test('wide monitors are used from edge to edge', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'needs a wide screen')
  await signIn(page, 'owner', 'ru')
  await page.setViewportSize({ width: 3440, height: 1440 })
  for (const path of ['/overview', '/debts', '/invoices', '/clients', '/invoices/1', '/clients/1']) {
    await page.goto(path)
    await expect(page.locator('main section').first()).toBeVisible()
    const right = await page
      .locator('main section')
      .evaluateAll((cards) => Math.max(...cards.map((card) => card.getBoundingClientRect().right)))
    expect(right, path).toBeGreaterThan(3440 - 60)
  }
})

test('a side panel keeps its actions in view and scrolls in one place', async ({ page }) => {
  await signIn(page, 'owner', 'ru')
  await page.goto('/debts')
  await page.getByRole('main').locator('a[href*="invoice="], a[href*="client="]').first().click()
  const card = panel(page)
  await expect(card.getByRole('tab').first()).toBeVisible()
  for (const tab of await card.getByRole('tab').all()) {
    await tab.click()
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    await expect(card.locator('footer').getByRole('button').first()).toBeInViewport({ ratio: 1 })
    const scrollable = await card.evaluate(
      (root) =>
        [root, ...root.querySelectorAll('*')].filter((element) => {
          const { overflowY } = getComputedStyle(element)
          return /auto|scroll/.test(overflowY) && element.scrollHeight > element.clientHeight + 1
        }).length,
    )
    expect(scrollable).toBeLessThanOrEqual(1)
  }
})
