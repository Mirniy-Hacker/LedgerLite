/** One real login per role; the tests reuse the sessions, so they never trip
 *  the login throttling they would otherwise look like an attack to. */
import { expect, test } from '@playwright/test'
import { authFile, chooseLanguage, password, type Role } from './helpers'

for (const role of ['manager', 'owner'] satisfies Role[]) {
  test(`sign in as ${role}`, async ({ page }) => {
    await chooseLanguage(page, 'ru')
    await page.goto('/')
    await page.getByLabel('Логин').fill(role)
    await page.getByLabel('Пароль').fill(password(role))
    await page.getByRole('button', { name: 'Войти' }).click()
    await expect(page.getByRole('heading', { name: 'Обзор' })).toBeVisible()
    await page.context().storageState({ path: authFile(role) })
  })
}
