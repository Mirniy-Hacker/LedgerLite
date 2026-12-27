/** The three languages: nothing untranslated, nothing cut off. Read-only, like smoke. */
import { readdirSync, readFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'
import type { Language, Message, Plural } from '../src/i18n'
import {
  api,
  authFile,
  expectNoCutControls,
  expectNoSidewaysScroll,
  expectNoSpilledText,
  panel,
  signIn,
} from './helpers'

const LANGUAGES: Language[] = ['uk', 'en', 'ru']

/** Letters that give away a text left in another language. */
const FOREIGN: Record<Language, RegExp> = {
  uk: /[ыэъё]/i,
  en: /[а-яёіїєґ]/i,
  ru: /[іїєґ]/i,
}

test('the catalogues are complete and consistent', async () => {
  // The i18n module reads the saved choice when it is loaded.
  Object.assign(globalThis, {
    localStorage: { getItem: () => null },
    document: { documentElement: {} },
  })
  const slots = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
  let checked = 0
  for (const file of readdirSync('src/i18n/messages')) {
    const catalogue = await import(`../src/i18n/messages/${file}`)
    for (const group of Object.values<Record<string, Message | Plural>>(catalogue)) {
      for (const [key, entry] of Object.entries(group)) {
        for (const language of LANGUAGES) {
          const text = [entry[language]].flat()
          const place = `${file}: ${key}.${language}`
          expect(
            text.every((form) => form.trim()),
            place,
          ).toBe(true)
          expect(text.join(' '), place).not.toMatch(FOREIGN[language])
          expect(slots(text.join(' ')), place).toEqual(slots([entry.ru].flat().join(' ')))
        }
        checked += 1
      }
    }
  }
  expect(checked).toBeGreaterThan(200)
})

test('no interface text stands outside the catalogues', () => {
  const left: string[] = []
  for (const name of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
    const file = name.replaceAll('\\', '/')
    if (!/\.tsx?$/.test(file) || file.startsWith('i18n/')) continue
    const code = readFileSync(`src/${file}`, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '')
    for (const line of code.split('\n'))
      if (FOREIGN.en.test(line)) left.push(`${file}: ${line.trim()}`)
  }
  expect(left).toEqual([])
})

/** Everything people entered: it is shown as is in every language. */
function watchData(page: Page) {
  const data = new Set<string>()
  const collect = (value: unknown) => {
    if (typeof value === 'string') {
      if (FOREIGN.en.test(value)) data.add(value)
    } else if (value && typeof value === 'object') Object.values(value).forEach(collect)
  }
  page.on('response', async (response) => {
    if (!response.url().includes('/api/')) return
    const body = await response.json().catch(() => null)
    collect(body)
    const name: string | undefined = body?.user?.name
    if (name)
      data.add(
        name
          .split(' ')
          .map((part) => part[0])
          .join(''),
      )
  })
  return data
}

/** What a person can read or a screen reader can say, without the data. */
async function interfaceTexts(page: Page, data: Set<string>) {
  const texts = await page.evaluate(() => {
    const found: string[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    // The names of the languages in the menu are the same everywhere.
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement?.closest('[lang], script')) {
        found.push(walker.currentNode.textContent ?? '')
      }
    }
    for (const element of document.querySelectorAll('body *')) {
      for (const name of ['aria-label', 'title', 'placeholder', 'aria-description']) {
        found.push(element.getAttribute(name) ?? '')
      }
    }
    return found
  })
  const values = [...data].sort((a, b) => b.length - a.length)
  return texts.map((text) => values.reduce((rest, value) => rest.replaceAll(value, ''), text))
}

for (const language of LANGUAGES) {
  test(`${language}: every screen, panel, form and menu is translated and fits`, async ({
    page,
  }, info) => {
    test.setTimeout(90_000)
    const data = watchData(page)
    await signIn(page, 'owner', language)
    const isPhone = info.project.name !== 'desktop'

    const check = async (place: string) => {
      const texts = await interfaceTexts(page, data)
      expect(
        texts.filter((text) => FOREIGN[language].test(text)),
        `${language}, ${place}`,
      ).toEqual([])
      await expectNoSidewaysScroll(page)
      await expectNoSpilledText(page)
    }
    const settled = () => page.waitForLoadState('networkidle')
    const main = page.getByRole('main')

    const { id } = (await api(page, 'GET', '/invoices?state=partial')).body.results[0]
    const refunded = (await api(page, 'GET', '/invoices?state=refunded')).body.results[0].id
    const client = (await api(page, 'GET', `/invoices/${id}`)).body.client.id
    for (const width of isPhone ? [390, 320] : [1280, 1920]) {
      await page.setViewportSize({ width, height: 844 })
      for (const path of [
        '/overview',
        '/debts',
        '/invoices',
        `/invoices/${id}`,
        `/invoices/${refunded}`,
        '/clients',
        `/clients/${client}`,
        '/nowhere',
      ]) {
        await page.goto(path)
        await settled()
        await expect(main.getByRole('heading').or(main.getByRole('link')).first()).toBeVisible()
        await check(`${path} at ${width}`)
        await expectNoCutControls(page)
        for (const tab of await main.getByRole('tab').all()) {
          await tab.click()
          await check(`a tab of ${path}`)
        }
      }
      for (const path of [`/debts?invoice=${id}`, `/invoices?client=${client}`]) {
        await page.goto(path)
        await settled()
        for (const tab of await panel(page).getByRole('tab').all()) {
          await tab.click()
          await check(`a tab of ${path}`)
          await expectNoCutControls(page)
        }
      }
    }

    // Forms with their errors, and every menu of a record.
    await page.goto(`/invoices/${id}`)
    await settled()
    await main.locator('button[aria-haspopup]').filter({ visible: true }).last().click()
    await expect(page.getByRole('menuitem').nth(2)).toBeVisible()
    await check('the menu of an invoice')
    if (!isPhone) {
      for (const path of ['/invoices?state=partial', '/clients?sort=-overdue']) {
        await page.goto(path)
        await settled()
        await main
          .locator('tbody tr')
          .first()
          .click({ button: 'right', position: { x: 300, y: 20 } })
        await expect(page.getByRole('menuitem').nth(3)).toBeVisible()
        await check(`the menu of a row of ${path}`)
      }
    }
    for (let index = 0; index < 2; index += 1) {
      await page.goto('/overview')
      await settled()
      await page.locator('button:has(.lucide-plus)').filter({ visible: true }).first().click()
      await page.getByRole('menuitem').nth(index).click()
      await panel(page).locator('button[type=submit]').click()
      await check(index ? 'a new client' : 'a new invoice')
      await expectNoCutControls(page)
    }
    await page.goto('/debts')
    await settled()
    await main.locator('button:has(.lucide-hand-coins)').first().click()
    await panel(page).locator('input').first().fill('0')
    await panel(page).locator('button[type=submit]').click()
    await check('a payment')
    await expectNoCutControls(page)
  })
}

test('Ukrainian comes first, and the choice outlives the visit', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Вхід' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')

  // Typed text survives the switch.
  await page.getByLabel('Логін').fill('nobody')
  await page.getByRole('button', { name: 'Мова: Українська' }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expect(page.getByLabel('Username')).toHaveValue('nobody')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expectNoSidewaysScroll(page)
})

test('the profile menu switches a working screen in place', async ({ page }) => {
  const data = watchData(page)
  await signIn(page, 'owner', 'uk')
  await page.goto('/invoices?sort=-balance')
  await expect(page.getByRole('main').getByRole('link').first()).toBeVisible()
  for (const [language, name, title, profile] of [
    ['en', 'English', 'Invoices', /^Профіль|Власник/],
    ['ru', 'Русский', 'Счета', /^Profile|Owner/],
    ['uk', 'Українська', 'Рахунки', /^Профиль|Владелец/],
  ] as const) {
    await page.getByRole('button', { name: profile }).filter({ visible: true }).click()
    await page.getByRole('menuitemradio', { name }).click()
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
    await expect(page).toHaveURL(/\/invoices\?sort=-balance$/)
    await expect(page.getByRole('menu')).toHaveCount(0)
    const texts = await interfaceTexts(page, data)
    expect(texts.filter((text) => FOREIGN[language].test(text))).toEqual([])
  }
})

test('the language changes how money is written, not how much or in what', async ({ browser }) => {
  const written: string[] = []
  const typed = { uk: '1 000,50', en: '1,000.50', ru: '1 000,50' }
  for (const language of LANGUAGES) {
    const page = await browser.newPage()
    await signIn(page, 'owner', language)
    const all = (await api(page, 'GET', '/invoices?state=partial&sort=-balance')).body.results
    await page.goto(`/invoices/${all[0].id}`)
    const main = page.getByRole('main')
    await main.locator('button:has(.lucide-hand-coins)').first().click()
    const form = panel(page)
    written.push(await form.getByText('₴').first().innerText())
    await form.locator('input').first().fill(typed[language])
    // The remainder is shown before sending, so nothing has to be saved here.
    const rest = (Number(all[0].balance) - 1000.5).toFixed(2).replace(/\D/g, '')
    await expect.poll(async () => (await form.innerText()).replace(/\D/g, '')).toContain(rest)
    await page.close()
  }
  expect(new Set(written.map((text) => text.replace(/\D/g, ''))).size).toBe(1)
  expect(written[1]).toMatch(/^₴\d{1,3}(,\d{3})*/)
})

test('a mistyped amount is refused in English too, never read as thousands', async ({ page }) => {
  await signIn(page, 'owner', 'en')
  await page.goto('/debts')
  await page.getByRole('main').locator('button:has(.lucide-hand-coins)').first().click()
  const form = panel(page)
  for (const text of ['0,500', '012,500', '1,2345', '1,23,456']) {
    await form.getByLabel('Payment amount').fill(text)
    await form.getByRole('button', { name: 'Record payment' }).click()
    await expect(form.getByText(/Enter an amount/), text).toBeVisible()
  }
})

test('server messages follow the language of the interface', async ({ request }) => {
  const { cookies } = JSON.parse(readFileSync(authFile('manager'), 'utf8'))
  const cookie = cookies.map((item: any) => `${item.name}=${item.value}`).join('; ')
  const answers = await Promise.all(
    LANGUAGES.map(async (language) => {
      const response = await request.get('/api/invoices/999999999', {
        headers: { Cookie: cookie, 'Accept-Language': language },
      })
      expect(response.status()).toBe(404)
      return (await response.json()).message as string
    }),
  )
  expect(new Set(answers).size).toBe(3)
  answers.forEach((text, index) => expect(text).not.toMatch(FOREIGN[LANGUAGES[index]]))
})
