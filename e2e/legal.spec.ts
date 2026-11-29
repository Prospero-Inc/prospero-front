import { expect, type Page, test } from '@playwright/test'

// Legal (docs/diseno-mobile.html 11, 03 and 23): public pages, the register
// checkbox, the one-time acceptance screen and the notice before Gmail.

test.use({ serviceWorkers: 'block' })

const BACKEND = 'http://localhost:4555'

type FakeRequest = {
  method: string
  path: string
  body: Record<string, unknown> | undefined
  headers: Record<string, string>
}
const requests = async (page: Page): Promise<FakeRequest[]> =>
  (await page.request.get(`${BACKEND}/__requests`)).json()

const login = async (page: Page, email = 'ana@example.com') => {
  await page.goto('/auth/login')
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill('Sup3r-secret!')
  await page
    .locator('form')
    .getByRole('button', { name: 'Iniciar sesión' })
    .click()
  await page.waitForURL('**/dashboard')
}

const tabBar = (page: Page) =>
  page.getByRole('navigation', { name: 'Navegación principal' })

test.describe('public pages, no session', () => {
  for (const { url, title } of [
    { url: '/privacidad', title: 'Política de privacidad' },
    { url: '/terminos', title: 'Términos de uso' },
    { url: '/en/privacidad', title: 'Privacy policy' },
    { url: '/en/terminos', title: 'Terms of use' }
  ])
    test(`${url} opens without logging in`, async ({ page }) => {
      await page.goto(url)
      await expect(page).toHaveURL(new RegExp(`${url}$`))
      await expect(
        page.getByRole('heading', { level: 1, name: title })
      ).toBeVisible()
      await expect(page.getByText(/2026-12-01/)).toBeVisible()
    })

  test('the privacy policy carries the Limited Use statement', async ({
    page
  }) => {
    for (const url of ['/privacidad', '/en/privacidad']) {
      await page.goto(url)
      await expect(
        page.getByText(/including the Limited Use requirements/).first()
      ).toBeVisible()
      await expect(page.getByText('Michael Scott Lovo Rodriguez')).toHaveCount(
        1
      )
    }
  })

  test('the login links to both pages', async ({ page }) => {
    await page.goto('/auth/login')
    await expect(
      page.getByRole('link', { name: 'Privacidad' })
    ).toHaveAttribute('href', '/privacidad')
    await expect(page.getByRole('link', { name: 'Términos' })).toHaveAttribute(
      'href',
      '/terminos'
    )
  })
})

test('register: nothing is sent until the terms are accepted', async ({
  page
}, testInfo) => {
  const email = `legal.${testInfo.project.name}.${Date.now()}@gmail.com`
  const signups = async () =>
    (await requests(page)).filter(
      r => r.path === '/api/auth/signup' && r.body?.email === email
    )
  await page.goto('/auth/register')
  await page.getByLabel('Nombre', { exact: true }).fill('Ana')
  await page.getByLabel('Apellido').fill('Martínez')
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Nombre de usuario').fill('anamtz')
  await page.getByLabel('Contraseña').fill(['Abcd', 'efg1', '!'].join(''))

  const checkbox = page.getByRole('checkbox', { name: /Acepto los/ })
  await expect(
    page.getByRole('link', { name: 'Términos de uso' })
  ).toHaveAttribute('target', '_blank')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(
    page.getByText('Tenés que aceptarlos para crear la cuenta')
  ).toBeVisible()
  await expect(checkbox).toHaveAttribute('aria-invalid', 'true')
  expect(await signups()).toHaveLength(0)

  // Keyboard: focus the box and tick it with the space bar.
  await checkbox.focus()
  await page.keyboard.press('Space')
  await expect(checkbox).toBeChecked()
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect.poll(signups).toHaveLength(1)
  expect((await signups())[0].body).toMatchObject({ acceptTerms: true })
  await page.waitForURL('**/auth/verify-account?**')
})

test('a user who never accepted sees the gate once, then the app', async ({
  page
}, testInfo) => {
  const tag = `terms.${testInfo.project.name}-${Date.now()}`
  await login(page, `${tag}@example.com`)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Antes de seguir' })
  ).toBeVisible()
  await expect(tabBar(page)).toBeHidden()

  const accept = page.getByRole('button', { name: 'Aceptar y continuar' })
  await expect(accept).toBeDisabled()
  await page.getByRole('checkbox', { name: /Acepto los/ }).check()
  await accept.click()

  await expect
    .poll(async () =>
      (
        await requests(page)
      ).some(
        r =>
          r.method === 'POST' &&
          r.path === '/api/auth/accept-terms' &&
          r.headers.authorization === `Bearer fake-access-token-${tag}`
      )
    )
    .toBe(true)
  await expect(page.getByText('Antes de seguir')).toBeHidden()
  await expect(tabBar(page)).toBeVisible()

  // Accepted: it doesn't come back on another screen.
  await page.goto('/more')
  await expect(page.getByRole('link', { name: 'Privacidad' })).toBeVisible()
  await expect(page.getByText('Antes de seguir')).toHaveCount(0)
})

test.describe('signed in', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
  })

  test('Más has a Legal group with both pages', async ({ page }) => {
    await page.goto('/more')
    await expect(
      page.getByRole('link', { name: 'Privacidad' })
    ).toHaveAttribute('href', '/privacidad')
    await page.getByRole('link', { name: 'Términos de uso' }).click()
    await page.waitForURL('**/terminos')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Términos de uso' })
    ).toBeVisible()
  })

  test('connecting Gmail explains what we read before going to Google', async ({
    page
  }) => {
    await page.route('**/api/proxy/read/gmail/connection*', route =>
      route.fulfill({
        json: {
          connected: false,
          status: null,
          lastSyncAt: null,
          autoDetectEnabled: true,
          notifyIncomeEnabled: true
        }
      })
    )
    let asked = 0
    await page.route('**/api/proxy/get-gmail-connect-url*', route => {
      asked++
      return route.fulfill({ json: { url: '/privacidad' } })
    })
    await page.goto('/settings/gmail')
    await page.getByRole('button', { name: 'Conectar Gmail' }).click()

    const sheet = page.getByRole('dialog', { name: 'Conectar Gmail' })
    await expect(sheet.getByText(/solo lectura/)).toBeVisible()
    await expect(
      sheet.getByRole('link', { name: 'Política de privacidad' })
    ).toHaveAttribute('href', '/privacidad')
    expect(asked).toBe(0)

    await sheet.getByRole('button', { name: 'Continuar a Google' }).click()
    await page.waitForURL('**/privacidad')
    expect(asked).toBe(1)
  })

  test('Gmail refused until the terms are accepted (403)', async ({ page }) => {
    await page.route('**/api/proxy/sync-gmail-now*', route =>
      route.fulfill({ status: 403, json: { message: 'Terms not accepted' } })
    )
    await page.goto('/settings/gmail')
    await page.getByRole('button', { name: 'Sincronizar ahora' }).click()
    await expect(
      page.getByText(
        'Aceptá los Términos y la Política de privacidad para sincronizar'
      )
    ).toBeVisible()

    // Back from Google's consent: the callback says why it didn't connect.
    await page.goto('/api/gmail/callback?code=c&state=terms-not-accepted')
    await expect(
      page.getByText(
        'Aceptá los Términos y la Política de privacidad para conectar Gmail.'
      )
    ).toBeVisible()
  })
})
