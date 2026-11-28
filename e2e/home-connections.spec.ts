import { expect, type Page, test } from '@playwright/test'

import {
  connectionRows,
  formatDayAndTime
} from '../src/components/dashboard/connections'

// Conexiones en Inicio (docs/diseno-mobile.html, 21): the red "Gmail se
// desconectó" alert under the hero and the "Conexiones" card at the end,
// one row per source the user set up.

// page.route can't see requests the service worker handles.
test.use({ serviceWorkers: 'block', timezoneId: 'America/El_Salvador' })

// Friday 27 Nov 2026, 15:06 in El Salvador.
const NOW = new Date('2026-11-27T21:06:00.000Z')
const minutesAgo = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000).toISOString()

const gmail = (
  status: 'Connected' | 'Disconnected' | 'Expired' | 'Revoked',
  lastSyncAt: string | null
) => ({
  connected: status === 'Connected',
  status,
  lastSyncAt,
  autoDetectEnabled: true,
  notifyIncomeEnabled: true
})

const shortcut: {
  lastTransaction: {
    id: number
    description: string | null
    amount: number
    date: string
    createdAt: string
  } | null
} = {
  lastTransaction: {
    id: 90,
    description: 'Puma',
    amount: 25,
    date: '2026-11-27T19:06:00.000Z',
    createdAt: minutesAgo(120)
  }
}

const spaces = (text: string) => text.replace(/\s/g, ' ')

test.describe('pure logic', () => {
  test('rows: only the sources that were ever set up', () => {
    expect(connectionRows(undefined, undefined)).toEqual([])
    expect(
      connectionRows(gmail('Disconnected', null), { lastTransaction: null })
    ).toEqual([])
    expect(connectionRows(gmail('Connected', null), undefined)).toEqual([
      { kind: 'gmail', isOk: true, lastSyncAt: null }
    ])
    expect(
      connectionRows(gmail('Revoked', '2026-11-26T21:05:00.000Z'), shortcut)
    ).toEqual([
      { kind: 'gmail', isOk: false, lastSyncAt: '2026-11-26T21:05:00.000Z' },
      {
        kind: 'shortcut',
        receivedAt: shortcut.lastTransaction!.createdAt,
        description: 'Puma',
        amount: 25
      }
    ])
    expect(connectionRows(gmail('Expired', null), undefined)[0]).toMatchObject({
      isOk: false
    })
    expect(
      connectionRows(gmail('Disconnected', null), shortcut).map(r => r.kind)
    ).toEqual(['shortcut'])
    expect(
      connectionRows(undefined, {
        lastTransaction: { ...shortcut.lastTransaction!, description: null }
      })
    ).toEqual([
      expect.objectContaining({ kind: 'shortcut', description: null })
    ])
  })

  test('"since": local day and time', () => {
    const now = new Date(2026, 10, 27, 15, 6).getTime()
    const at = (day: number, hour: number, minute: number) =>
      new Date(2026, 10, day, hour, minute).toISOString()
    expect(spaces(formatDayAndTime(at(26, 15, 5), 'es', now))).toBe(
      'ayer, 3:05 p. m.'
    )
    expect(spaces(formatDayAndTime(at(27, 9, 0), 'es', now))).toBe(
      'hoy, 9:00 a. m.'
    )
    expect(spaces(formatDayAndTime(at(20, 15, 5), 'es', now))).toBe(
      '20 nov, 3:05 p. m.'
    )
    expect(spaces(formatDayAndTime(at(25, 8, 0), 'es', now))).toBe(
      '25 nov, 8:00 a. m.'
    )
    expect(spaces(formatDayAndTime(at(26, 15, 5), 'en', now))).toBe(
      'yesterday, 3:05 PM'
    )
  })
})

const budget = (budgeted: number, spent: number) => ({
  budgeted,
  spent,
  remaining: budgeted - spent
})

const login = async (page: Page) => {
  await page.goto('/auth/login')
  await page.getByLabel('Correo electrónico').fill('ana@example.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('Sup3r-secret!')
  await page
    .locator('form')
    .getByRole('button', { name: 'Iniciar sesión' })
    .click()
  await page.waitForURL('**/dashboard')
}

const openHome = async (
  page: Page,
  {
    gmailStatus,
    shortcutStatus = shortcut,
    pending = 0,
    income = 650
  }: {
    gmailStatus: ReturnType<typeof gmail> | 'error'
    shortcutStatus?: typeof shortcut | 'error'
    pending?: number
    income?: number
  }
) => {
  await page.route('**/api/proxy/read/periods/current*', route =>
    route.fulfill({
      json: {
        key: '2026-11-16',
        startDate: '2026-11-16',
        endDate: null,
        isOpen: true,
        income,
        totalSpent: 412.35,
        balance: 237.65,
        budget: {
          necesidad: budget(325, 248.1),
          deseo: budget(195, 131.25),
          ahorro: budget(130, 33)
        },
        daysElapsed: 11,
        estimatedNextPaymentDate: '2026-12-01',
        estimatedDaysRemaining: 4,
        recentTransactions: []
      }
    })
  )
  await page.route('**/api/proxy/read/gmail/connection*', route =>
    gmailStatus === 'error'
      ? route.fulfill({ status: 500, json: { message: 'boom' } })
      : route.fulfill({ json: gmailStatus })
  )
  await page.route('**/api/proxy/read/shortcuts/status*', route =>
    shortcutStatus === 'error'
      ? route.fulfill({ status: 500, json: { message: 'boom' } })
      : route.fulfill({ json: shortcutStatus })
  )
  await page.route('**/api/proxy/read/review-queue/summary*', route =>
    route.fulfill({
      json: { pendingTransactions: pending, pendingSalaries: 0 }
    })
  )
  await login(page)
  await page.clock.setFixedTime(NOW)
  await page.goto('/dashboard')
  if (income > 0) await expect(page.getByText('$237.65')).toBeVisible()
  else await expect(page.getByText('Tu primer período')).toBeVisible()
}

const connections = (page: Page) =>
  page.getByRole('heading', { level: 2, name: 'Conexiones' })

test('everything working: no alert, both rows with their status', async ({
  page
}) => {
  await openHome(page, { gmailStatus: gmail('Connected', minutesAgo(40)) })

  await expect(page.getByText('Gmail se desconectó')).toHaveCount(0)
  await expect(connections(page)).toBeVisible()
  const gmailRow = page.getByRole('link', { name: /^Gmail/ })
  await expect(gmailRow).toHaveAttribute('href', /\/settings\/gmail$/)
  await expect(gmailRow).toContainText('Sincronizado hace 40 min')
  await expect(gmailRow.getByRole('img', { name: 'Funcionando' })).toHaveCount(
    1
  )
  const shortcutRow = page.getByRole('link', { name: /^Atajo de iPhone/ })
  await expect(shortcutRow).toHaveAttribute('href', /\/settings\/shortcut$/)
  await expect(shortcutRow).toContainText(
    'Último gasto hace 2 h · Puma, $25.00'
  )
})

test('Gmail revoked: red alert first, then the review alert', async ({
  page
}) => {
  await openHome(page, {
    gmailStatus: gmail('Revoked', '2026-11-26T21:05:00.000Z'),
    pending: 3
  })

  const lost = page.getByText('Gmail se desconectó')
  const review = page.getByText('3 movimientos por revisar')
  await expect(lost).toBeVisible()
  await expect(
    page.getByText('Los avisos de tus bancos no están entrando')
  ).toBeVisible()
  await expect(review).toBeVisible()
  const lostY = (await lost.boundingBox())?.y ?? Infinity
  const reviewY = (await review.boundingBox())?.y ?? -Infinity
  expect(lostY).toBeLessThan(reviewY)
  await expect(page.getByRole('link', { name: 'Reconectar' })).toHaveAttribute(
    'href',
    /\/settings\/gmail$/
  )

  const gmailRow = page.getByRole('link', { name: /^Gmail/ })
  await expect(gmailRow).toHaveText(/Desconectado · desde ayer, 3:05\sp\.\sm\./)
  await expect(gmailRow.getByRole('img', { name: 'Desconectado' })).toHaveCount(
    1
  )
})

test('dark mode: the alert uses the dark red of the design', async ({
  page
}) => {
  await openHome(page, { gmailStatus: gmail('Expired', null) })
  await page.goto('/more')
  await page.getByRole('button', { name: /^Apariencia/ }).click()
  await page.getByRole('button', { name: 'Oscuro', exact: true }).click()
  await page.goto('/dashboard')

  const alert = page.getByText('Gmail se desconectó').locator('xpath=../..')
  await expect(alert).toHaveCSS('background-color', 'rgb(58, 27, 31)')
  await expect(page.getByRole('link', { name: 'Reconectar' })).toHaveCSS(
    'background-color',
    'rgb(201, 42, 45)'
  )
  await expect(page.getByRole('link', { name: /^Gmail/ })).toContainText(
    /Desconectado$/
  )
})

test('no connections: neither the alert nor the card', async ({ page }) => {
  await openHome(page, {
    gmailStatus: gmail('Disconnected', null),
    shortcutStatus: { lastTransaction: null }
  })

  await expect(page.getByText('Recientes')).toBeVisible()
  await expect(page.getByText('Gmail se desconectó')).toHaveCount(0)
  await expect(connections(page)).toHaveCount(0)
})

test('a failed source just drops its row', async ({ page }) => {
  await openHome(page, { gmailStatus: 'error' })

  await expect(connections(page)).toBeVisible()
  await expect(page.getByRole('link', { name: /^Gmail/ })).toHaveCount(0)
  await expect(
    page.getByRole('link', { name: /^Atajo de iPhone/ })
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0)
})

test('connected but never synced: just "Conectado"', async ({ page }) => {
  await openHome(page, { gmailStatus: gmail('Connected', null) })

  await expect(page.getByRole('link', { name: /^Gmail/ })).toHaveText(
    /Conectado$/
  )
})

test('shortcut expense without description shows only the amount', async ({
  page
}) => {
  await openHome(page, {
    gmailStatus: 'error',
    shortcutStatus: {
      lastTransaction: { ...shortcut.lastTransaction!, description: null }
    }
  })

  const row = page.getByRole('link', { name: /^Atajo de iPhone/ })
  await expect(row).toContainText('Último gasto hace 2 h · $25.00')
  await expect(row).not.toContainText('null')
})

test('a failed shortcut fetch drops only its row', async ({ page }) => {
  await openHome(page, {
    gmailStatus: gmail('Connected', minutesAgo(40)),
    shortcutStatus: 'error'
  })

  await expect(page.getByRole('link', { name: /^Gmail/ })).toBeVisible()
  await expect(
    page.getByRole('link', { name: /^Atajo de iPhone/ })
  ).toHaveCount(0)
})

test('empty Inicio with Gmail revoked: the alert yes, the card no', async ({
  page
}) => {
  await openHome(page, {
    gmailStatus: gmail('Revoked', minutesAgo(60)),
    income: 0
  })

  await expect(page.getByText('Gmail se desconectó')).toBeVisible()
  await expect(connections(page)).toHaveCount(0)
})
