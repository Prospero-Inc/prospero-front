import { expect, type Locator, type Page, test } from '@playwright/test'

// Eliminar cuenta (docs/diseno-mobile.html 09 and 23 D): the sheet asks for
// the password (or the 2FA code), and only a 204 signs out.
// e2e/fake-backend.mjs answers by the factor sent: `wrong` / `000000` 401,
// `busy` 409, `google-down` / `503503` 503, `no-password` 400, `too-many` 429.

test.use({ serviceWorkers: 'block' })

const BACKEND = 'http://localhost:4555'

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

const openSheet = async (page: Page) => {
  await page.goto('/settings/security')
  await page.getByRole('button', { name: 'Eliminar cuenta' }).click()
  const sheet = page.getByRole('dialog', { name: 'Eliminar cuenta' })
  await expect(sheet).toBeVisible()
  return sheet
}

const sendPassword = async (sheet: Locator, password: string) => {
  await sheet.getByLabel('Tu contraseña').fill(password)
  await sheet.getByRole('button', { name: 'Eliminar mi cuenta' }).click()
}

const enterCode = async (scope: Locator, code: string) => {
  for (let index = 0; index < code.length; index++) {
    const box = scope.getByLabel(`Dígito ${index + 1} del código`)
    await expect(box).toBeEnabled()
    await box.fill(code.charAt(index))
  }
}

test.describe('with a password', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
  })

  test('the right password deletes it and lands on the login', async ({
    page
  }, testInfo) => {
    const password = `Right-${testInfo.project.name}-${Date.now()}`
    const sheet = await openSheet(page)
    await expect(sheet.getByText('No se puede deshacer.')).toBeVisible()
    // The fake backend's Gmail is connected.
    await expect(
      sheet.getByText(/También desconectamos Gmail en Google/)
    ).toBeVisible()
    await expect(sheet.getByLabel('Tu contraseña')).toHaveAttribute(
      'autocomplete',
      'current-password'
    )
    await sendPassword(sheet, password)
    await page.waitForURL('**/auth/login?accountDeleted=1')
    await expect(page.getByText('Tu cuenta fue eliminada.')).toBeVisible()

    const sent: { path: string; body: unknown }[] = await (
      await page.request.get(`${BACKEND}/__requests`)
    ).json()
    expect(
      sent.filter(
        r =>
          r.path === '/api/auth/delete-account' &&
          JSON.stringify(r.body) === JSON.stringify({ password })
      )
    ).toHaveLength(1)
  })

  test('a wrong password stays in the sheet with the error', async ({
    page
  }) => {
    const sheet = await openSheet(page)
    await sendPassword(sheet, 'wrong')
    await expect(sheet.getByText('La contraseña no es correcta.')).toBeVisible()
    await expect(sheet.getByLabel('Tu contraseña')).toHaveValue('')
    await expect(page).toHaveURL(/\/settings\/security$/)
  })

  for (const { factor, message } of [
    { factor: 'busy', message: /Estamos sincronizando tu Gmail/ },
    { factor: 'google-down', message: /Google no confirmó la desconexión/ },
    { factor: 'too-many', message: /Demasiados intentos/ }
  ])
    test(`"${factor}" keeps the account and says to retry`, async ({
      page
    }) => {
      const sheet = await openSheet(page)
      await sendPassword(sheet, factor)
      await expect(page.getByText(message).first()).toBeVisible()
      await expect(sheet).toBeVisible()
      await expect(page).toHaveURL(/\/settings\/security$/)
    })

  test('an account without a password is sent to create one', async ({
    page
  }) => {
    const sheet = await openSheet(page)
    await sendPassword(sheet, 'no-password')
    await expect(sheet.getByText(/Tu cuenta no tiene contraseña/)).toBeVisible()
    await sheet.getByRole('button', { name: 'Cambiar contraseña' }).click()
    await expect(
      page.getByRole('button', { name: 'Mandar enlace' })
    ).toBeVisible()
  })
})

test('with 2FA the code is asked and sent on the sixth digit', async ({
  page
}, testInfo) => {
  await login(page, `twofa.${testInfo.project.name}-${Date.now()}@example.com`)
  const sheet = await openSheet(page)
  await expect(sheet.getByLabel('Tu contraseña')).toHaveCount(0)

  await enterCode(sheet, '000000')
  await expect(sheet.getByRole('alert')).toBeVisible()

  // Google failed after the code was spent: wait for the next one.
  await enterCode(sheet, '503503')
  await expect(
    page.getByText(/Esperá el siguiente código de tu app/).first()
  ).toBeVisible()
  await expect(sheet.getByLabel('Dígito 1 del código')).toHaveValue('')

  await enterCode(sheet, '123456')
  await page.waitForURL('**/auth/login?accountDeleted=1')
  await expect(page.getByText('Tu cuenta fue eliminada.')).toBeVisible()
})
