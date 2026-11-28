import { expect, type Page, test } from '@playwright/test'

import {
  areOpposite,
  differenceCents,
  differenceTone,
  parseBalance,
  toCents
} from '../src/components/reconcile/diff'

// Cuadrar con el banco (docs/diseno-mobile.html 22–22c). The fake backend
// answers GET /reconciliation by the login email: reconcile-none (never
// reconciled), reconcile-one (only Agrícola has a base) and reconcile-both.

const BACKEND = 'http://localhost:4555'

// Screenshots for the design review: SHOTS_DIR=/some/dir, iPhone only.
const SHOTS_DIR = process.env.SHOTS_DIR

test.use({ serviceWorkers: 'block' })

test.describe('pure logic', () => {
  test('difference per bolsa in cents', () => {
    expect(toCents(0.1 + 0.2)).toBe(30)
    expect(differenceCents(null, 100)).toBeNull()
    expect(differenceCents(173.4, null)).toBeNull()
    expect(differenceCents(173.4, 155)).toBe(-1840)
    expect(differenceCents(247.85, 247.85)).toBe(0)
    expect(differenceTone(0)).toBe('ok')
    expect(differenceTone(-1)).toBe('less')
    expect(differenceTone(1200)).toBe('more')
  })

  test('opposite differences, within one cent', () => {
    expect(areOpposite(1200, -1200)).toBe(true)
    expect(areOpposite(-1200, 1201)).toBe(true)
    expect(areOpposite(1200, -1199)).toBe(true)
    expect(areOpposite(1200, -1198)).toBe(false)
    expect(areOpposite(1200, 1200)).toBe(false)
    expect(areOpposite(0, 0)).toBe(false)
    expect(areOpposite(1, -1)).toBe(true)
    expect(areOpposite(1200, null)).toBe(false)
    expect(areOpposite(null, -1200)).toBe(false)
  })

  test('typed balance', () => {
    expect(parseBalance('')).toBeNull()
    expect(parseBalance('155')).toBe(155)
    expect(parseBalance('161,40')).toBe(161.4)
    expect(parseBalance('0')).toBe(0)
    expect(parseBalance('0.00')).toBe(0)
    expect(parseBalance('12.345')).toBeNull()
    expect(parseBalance('-5')).toBeNull()
    expect(parseBalance('10000001')).toBeNull()
  })

  test('typed balance, edge cases', () => {
    expect(parseBalance('  ')).toBeNull()
    expect(parseBalance(' 1 234,50 ')).toBe(1234.5)
    expect(parseBalance('1.234,50')).toBe(1234.5)
    expect(parseBalance('0,5')).toBe(0.5)
    expect(parseBalance('0,0')).toBe(0)
    expect(parseBalance('00')).toBe(0)
    expect(parseBalance('0.001')).toBeNull()
    expect(parseBalance('-0')).toBeNull()
    expect(parseBalance('-0.50')).toBeNull()
    expect(parseBalance('abc')).toBeNull()
    expect(parseBalance('$12')).toBeNull()
    expect(parseBalance('10000000')).toBe(10_000_000)
    expect(parseBalance('10000000.01')).toBeNull()
  })

  test('opposite differences, exact one-cent edge both ways', () => {
    expect(areOpposite(-1200, 1199)).toBe(true)
    expect(areOpposite(-1200, 1198)).toBe(false)
    expect(areOpposite(1, -2)).toBe(true)
    expect(areOpposite(1, -3)).toBe(false)
    expect(areOpposite(1, 0)).toBe(false)
  })
})

const login = async (page: Page, scenario: 'none' | 'one' | 'both') => {
  const tag = `reconcile-${scenario}.${test.info().project.name}${
    test.info().workerIndex
  }${Date.now()}`
  await page.goto('/auth/login')
  await page.getByLabel('Correo electrónico').fill(`${tag}@example.com`)
  await page.getByLabel('Contraseña', { exact: true }).fill('Sup3r-secret!')
  await page
    .locator('form')
    .getByRole('button', { name: 'Iniciar sesión' })
    .click()
  await page.waitForURL('**/dashboard')
  return `Bearer fake-access-token-${tag}`
}

const lastRequest = async (
  page: Page,
  authorization: string,
  method: string,
  path: RegExp
) => {
  const requests: {
    method: string
    path: string
    body: unknown
    headers: Record<string, string>
  }[] = await (await page.request.get(`${BACKEND}/__requests`)).json()
  return requests
    .filter(
      r =>
        r.method === method &&
        path.test(r.path) &&
        r.headers.authorization === authorization
    )
    .at(-1)
}

const shot = async (page: Page, name: string) => {
  if (!SHOTS_DIR || test.info().project.name !== 'iphone') return
  // After the launch splash is gone; the phone viewport, like the design.
  await expect(page.locator('#app-splash')).toHaveCount(0)
  await page.screenshot({ path: `${SHOTS_DIR}/${name}.png` })
}

const bolsa = (page: Page, name: 'BAC · Necesidades' | 'Agrícola · Deseos') =>
  page.getByRole('region', { name })

const save = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })

test('Más → Cuadrar con el banco, a sub-screen without tab bar', async ({
  page
}) => {
  await login(page, 'none')
  await page.goto('/more')
  await page.getByRole('link', { name: /Cuadrar con el banco/ }).click()
  await page.waitForURL('**/reconcile')
  await expect(
    page.getByText('Escribí el saldo disponible de BAC hoy')
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Más/ }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Inicio' })).toHaveCount(0)
})

test('A · first time: saves the starting point without a sheet', async ({
  page
}) => {
  const authorization = await login(page, 'none')
  await page.goto('/reconcile')

  await expect(
    page.getByText('Esto compara cada cuenta con su bolsa.', { exact: false })
  ).toBeVisible()
  await expect(
    page.getByText('Escribí el saldo disponible de Agrícola hoy')
  ).toBeVisible()
  await expect(page.getByText('Podés cargar solo una bolsa')).toBeVisible()
  const button = save(page, 'Guardar como punto de partida')
  await expect(button).toBeDisabled()
  await shot(page, 'A-primera-vez')

  await page.getByLabel('Saldo disponible de BAC').fill('12.345')
  await expect(page.getByText('Escribí un monto válido')).toBeVisible()
  await expect(button).toBeDisabled()
  await page.getByLabel('Saldo disponible de BAC').fill('98')
  await expect(button).toBeEnabled()
  await button.click()

  await expect(page.getByText('Cuadre guardado')).toBeVisible()
  const post = await lastRequest(
    page,
    authorization,
    'POST',
    /^\/api\/reconciliation\/checkpoints$/
  )
  expect(post?.body).toEqual({ necesidad: 98 })
  await expect(page.getByLabel('Saldo disponible de BAC')).toHaveValue('')
})

test('one bolsa with base, the other still a starting point', async ({
  page
}) => {
  const authorization = await login(page, 'one')
  await page.goto('/reconcile')

  await expect(page.getByText('2 movimientos por revisar')).toBeVisible()
  await expect(
    bolsa(page, 'BAC · Necesidades').getByText(
      'Escribí el saldo disponible de BAC hoy'
    )
  ).toBeVisible()
  const agricola = bolsa(page, 'Agrícola · Deseos')
  await expect(agricola.getByText('Base 13 nov')).toBeVisible()
  await expect(agricola.getByText('$173.40')).toBeVisible()
  await expect(agricola.getByText('Netflix, $11.99, sin marcar')).toBeVisible()
  await expect(agricola.getByRole('link', { name: 'Marcar' })).toHaveAttribute(
    'href',
    /\/fixed-expenses$/
  )
  await expect(page.getByText('Podés cargar solo una bolsa')).toHaveCount(0)

  await page.getByLabel('Saldo disponible de BAC').fill('100')
  await expect(save(page, 'Guardar como punto de partida')).toBeEnabled()
  await page.getByLabel('Saldo disponible de Agrícola').fill('173.40')
  await expect(agricola.getByText('Cuadra ✓')).toBeVisible()
  await shot(page, 'A2-una-bolsa')

  await save(page, 'Ajustar y guardar').click()
  const sheet = page.getByRole('dialog', { name: '¿Ajustar y guardar?' })
  await expect(
    sheet.getByText('Punto de partida', { exact: true })
  ).toBeVisible()
  await expect(sheet.getByText('$0.00 de diferencia')).toBeVisible()
  await expect(sheet.getByText('Gmail está desconectado')).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Ajustar y guardar' }).click()

  await expect(page.getByText('Cuadre guardado')).toBeVisible()
  const post = await lastRequest(
    page,
    authorization,
    'POST',
    /^\/api\/reconciliation\/checkpoints$/
  )
  expect(post?.body).toEqual({ necesidad: 100, deseo: 173.4 })
})

test('B · one difference: hints and "Registrar como gasto"', async ({
  page
}) => {
  await login(page, 'both')
  await page.goto('/reconcile')

  await expect(page.getByText('Gmail se desconectó')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Reconectar' })).toHaveAttribute(
    'href',
    /\/settings\/gmail$/
  )

  const bac = bolsa(page, 'BAC · Necesidades')
  const agricola = bolsa(page, 'Agrícola · Deseos')
  await page.getByLabel('Saldo disponible de BAC').fill('247.85')
  await expect(bac.getByText('Cuadra ✓')).toBeVisible()
  // Matches: no breakdown left to explain.
  await expect(bac.getByText('= Esperado')).toHaveCount(0)

  await page.getByLabel('Saldo disponible de Agrícola').fill('155')
  await expect(agricola.getByText('Tenés $18.40 menos')).toBeVisible()
  await expect(agricola.getByText('de esta quincena')).toContainText('$140.10')
  await expect(agricola.getByText('de esta quincena')).toContainText('$33.30')
  await expect(agricola.getByText('Netflix, $11.99, sin marcar')).toBeVisible()
  await expect(
    page.getByText('Probablemente un gasto está en la bolsa equivocada')
  ).toHaveCount(0)
  await shot(page, 'B-una-diferencia')
  await page.mouse.wheel(0, 500)
  await page.waitForTimeout(300)
  await shot(page, 'B1-pistas')

  await agricola.getByRole('button', { name: 'Registrar como gasto' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByLabel('Monto')).toHaveValue('18.40')
  await expect(sheet.getByRole('button', { name: 'Deseo' })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await shot(page, 'B2-registrar-como-gasto')
})

test('C/D · opposite differences and the confirmation sheet', async ({
  page
}) => {
  const authorization = await login(page, 'both')
  await page.goto('/reconcile')

  const bac = bolsa(page, 'BAC · Necesidades')
  const agricola = bolsa(page, 'Agrícola · Deseos')
  await page.getByLabel('Saldo disponible de BAC').fill('259.85')
  await page.getByLabel('Saldo disponible de Agrícola').fill('161,40')

  await expect(
    page.getByText(
      'Probablemente un gasto está en la bolsa equivocada o moviste plata entre cuentas'
    )
  ).toBeVisible()
  await expect(bac.getByText('Tenés $12.00 más')).toBeVisible()
  await expect(agricola.getByText('Tenés $12.00 menos')).toBeVisible()
  await expect(bac.getByText('¿Usaste ahorros?')).toBeVisible()
  await expect(agricola.getByText('¿Usaste ahorros?')).toHaveCount(0)
  await expect(bac.getByText('Esperado', { exact: true })).toBeVisible()
  await expect(page.getByText('Registrar como gasto')).toHaveCount(0)
  await expect(page.getByText('Netflix, $11.99, sin marcar')).toHaveCount(0)
  await shot(page, 'C-diferencias-opuestas')

  await save(page, 'Ajustar y guardar').click()
  const sheet = page.getByRole('dialog', { name: '¿Ajustar y guardar?' })
  await expect(sheet.getByText('El saldo real pasa a ser')).toBeVisible()
  await expect(sheet.getByText('+$12.00 de diferencia')).toBeVisible()
  await expect(sheet.getByText('−$12.00 de diferencia')).toBeVisible()
  await expect(
    sheet.getByText('Gmail está desconectado, así que pueden faltar gastos')
  ).toBeVisible()
  await shot(page, 'D-confirmacion')

  // Cancel sends nothing.
  await sheet.getByRole('button', { name: 'Cancelar' }).click()
  await expect(sheet).toBeHidden()
  expect(
    await lastRequest(
      page,
      authorization,
      'POST',
      /^\/api\/reconciliation\/checkpoints$/
    )
  ).toBeUndefined()

  await save(page, 'Ajustar y guardar').click()
  await page
    .getByRole('dialog', { name: '¿Ajustar y guardar?' })
    .getByRole('button', { name: 'Ajustar y guardar' })
    .click()
  await expect(page.getByText('Cuadre guardado')).toBeVisible()
  const post = await lastRequest(
    page,
    authorization,
    'POST',
    /^\/api\/reconciliation\/checkpoints$/
  )
  expect(post?.body).toEqual({ necesidad: 259.85, deseo: 161.4 })
})

test('E · history: differences in words, delete with a sheet', async ({
  page
}) => {
  const authorization = await login(page, 'both')
  await page.goto('/reconcile')

  const history = page.getByRole('region', { name: 'Historial' })
  const rows = page.getByRole('button', { name: /^Borrar el cuadre de/ })
  await expect(rows).toHaveCount(4)
  await expect(rows.nth(0)).toContainText('Agrícola · Deseos')
  await expect(rows.nth(0)).toContainText('13 nov, 6:10 p. m.')
  await expect(rows.nth(0)).toContainText('$85.00')
  await expect(rows.nth(0)).toContainText('−$4.20 menos')
  await expect(rows.nth(1)).toContainText('Cuadró ✓')
  await expect(rows.nth(2)).toContainText('Punto de partida')
  await expect(rows.nth(3)).toContainText('30 oct, 7:44 p. m.')
  await history.scrollIntoViewIfNeeded()
  await shot(page, 'E-historial')

  await rows.nth(0).click()
  const sheet = page.getByRole('dialog', { name: '¿Borrar este cuadre?' })
  await expect(sheet.getByText('el punto de partida vuelve')).toBeVisible()
  await sheet.getByRole('button', { name: 'Borrar' }).click()
  await expect(page.getByText('Cuadre borrado')).toBeVisible()
  expect(
    await lastRequest(
      page,
      authorization,
      'DELETE',
      /^\/api\/reconciliation\/checkpoints\/12$/
    )
  ).toBeDefined()
})

test('F · the new row in Más, and dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await login(page, 'both')
  await page.goto('/more')
  await expect(
    page.getByRole('link', { name: /Cuadrar con el banco/ })
  ).toHaveAttribute('href', /\/reconcile$/)
  await shot(page, 'F-mas')

  await page.goto('/reconcile')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByLabel('Saldo disponible de BAC').fill('259.85')
  await page.getByLabel('Saldo disponible de Agrícola').fill('155')
  await expect(
    bolsa(page, 'Agrícola · Deseos').getByText('Tenés $18.40 menos')
  ).toBeVisible()
  await shot(page, 'G-oscuro')
  await save(page, 'Ajustar y guardar').click()
  await expect(
    page.getByRole('dialog', { name: '¿Ajustar y guardar?' })
  ).toBeVisible()
  await shot(page, 'G2-oscuro-hoja')
})

test('a $0 balance is valid and is sent as 0', async ({ page }) => {
  const authorization = await login(page, 'none')
  await page.goto('/reconcile')
  const button = save(page, 'Guardar como punto de partida')
  await page.getByLabel('Saldo disponible de BAC').fill('0')
  await expect(page.getByText('Escribí un monto válido')).toHaveCount(0)
  await expect(button).toBeEnabled()
  await button.click()
  await expect(page.getByText('Cuadre guardado')).toBeVisible()
  const post = await lastRequest(
    page,
    authorization,
    'POST',
    /^\/api\/reconciliation\/checkpoints$/
  )
  expect(post?.body).toEqual({ necesidad: 0 })
})

test('only the bolsa with a balance is sent; clearing it disables save', async ({
  page
}) => {
  const authorization = await login(page, 'none')
  await page.goto('/reconcile')
  const button = save(page, 'Guardar como punto de partida')
  const field = page.getByLabel('Saldo disponible de Agrícola')
  await field.fill('50')
  await field.fill('')
  await expect(button).toBeDisabled()
  await field.fill('50')
  await button.click()
  await expect(page.getByText('Cuadre guardado')).toBeVisible()
  const post = await lastRequest(
    page,
    authorization,
    'POST',
    /^\/api\/reconciliation\/checkpoints$/
  )
  expect(post?.body).toEqual({ deseo: 50 })
})

test('offline: saving is disabled until the connection is back', async ({
  page,
  context
}) => {
  await login(page, 'none')
  await page.goto('/reconcile')
  await page.getByLabel('Saldo disponible de BAC').fill('98')
  const button = save(page, 'Guardar como punto de partida')
  await expect(button).toBeEnabled()
  await context.setOffline(true)
  await expect(button).toBeDisabled()
  await context.setOffline(false)
  await expect(button).toBeEnabled()
})
