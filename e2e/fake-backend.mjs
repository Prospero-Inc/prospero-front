// Minimal stand-in for prospero-backend used by the Playwright smoke tests:
// just enough auth for NextAuth plus transaction creation. Every other
// endpoint answers 404, which the pages already tolerate as "no data".
// GET /__requests returns what the front sent, so tests can assert on it.
import { createServer } from 'node:http'

const PORT = Number(process.env.FAKE_BACKEND_PORT ?? 4555)
const requests = []

const user = {
  id: 1,
  email: 'ana@example.com',
  username: 'ana',
  firstName: 'Ana',
  lastName: 'Martínez',
  enable2FA: false,
  isGoogleAccount: false,
  createdAt: '2026-03-14T12:00:00.000Z',
  payFrequency: 'Biweekly',
  needsPercent: 0.5,
  wantsPercent: 0.3,
  savingsPercent: 0.2,
  needsTermsAcceptance: false
}

// Like the real API for a new user: an open period with no income yet
// (the backend never 404s on /periods/current).
const emptyBudget = { budgeted: 0, spent: 0, remaining: 0 }
const emptyCurrentPeriod = {
  key: 'initial',
  startDate: null,
  endDate: null,
  isOpen: true,
  income: 0,
  totalSpent: 0,
  balance: 0,
  budget: { necesidad: emptyBudget, deseo: emptyBudget, ahorro: emptyBudget },
  daysElapsed: null,
  estimatedNextPaymentDate: null,
  estimatedDaysRemaining: null,
  recentTransactions: []
}

const tokens = () => ({
  accessToken: 'fake-access-token',
  accessTokenExpiresIn: 900,
  refreshToken: `fake-refresh-${Date.now()}`,
  user: {
    id: user.id,
    name: 'Ana Martínez',
    email: user.email,
    username: 'ana'
  }
})

// Token-renewal tests log in as `expiring.<x>@…` (the access token expires
// in 330 s, inside the front's 360 s renewal margin) or `dying.<x>@…`
// (expires in 368 s, but this backend rejects it 3 s after issuing it, as if
// the phone had slept past its expiry). Their tokens carry the tag so each
// test finds its own requests; refreshing one yields
// `fake-access-token-renewed-<tag>`.
const TAGGED = /^(expiring|dying)\.[\w-]+$/
const DYING_AFTER_MS = 3000
const taggedTokens = tag => ({
  ...tokens(),
  accessToken: `fake-access-token-${tag}-${Date.now()}`,
  accessTokenExpiresIn: tag.startsWith('expiring') ? 330 : 368,
  refreshToken: `fake-refresh-${tag}-${Date.now()}`
})
// Cuadrar con el banco: logging in as `reconcile-<scenario>[.<id>]@…` picks
// what GET /reconciliation answers for that session (default: never
// reconciled); the optional id lets each test find its own requests.
const RECONCILE_TAG = /^reconcile-(none|one|both)(\.[\w-]+)?$/
const reconcileTokens = tag => ({
  ...tokens(),
  accessToken: `fake-access-token-${tag}`,
  refreshToken: `fake-refresh-${tag}-${Date.now()}`
})
// Legal / delete account: `terms.<id>@…` hasn't accepted the current legal
// version until it POSTs /auth/accept-terms; `twofa.<id>@…` has 2FA on.
const ACCOUNT_TAG = /^(terms|twofa)\.[\w-]+$/
const acceptedTerms = new Set()
const accountTag = authorization =>
  /^Bearer fake-access-token-((?:terms|twofa)\.[\w-]+)$/.exec(
    authorization ?? ''
  )?.[1]
const profileFor = authorization => {
  const tag = accountTag(authorization) ?? ''
  return {
    ...user,
    enable2FA: tag.startsWith('twofa.'),
    needsTermsAcceptance: tag.startsWith('terms.') && !acceptedTerms.has(tag)
  }
}
// POST /auth/delete-account: the factor picks the answer (`wrong` /
// `000000` → 401, `busy` / `409409` → 409, `google-down` / `503503` → 503,
// `no-password` → 400, `too-many` → 429); anything else is deleted (204).
const DELETE_OUTCOMES = {
  wrong: [401, { message: 'Invalid credentials' }],
  '000000': [401, { message: 'Invalid credentials' }],
  busy: [409, { message: 'Sync in progress' }],
  409409: [409, { message: 'Sync in progress' }],
  'google-down': [503, { message: 'Google did not confirm' }],
  503503: [503, { message: 'Google did not confirm' }],
  'no-password': [400, { message: 'Create a password first' }],
  'too-many': [429, { message: 'Too many requests' }]
}
const deleteAccount = body => {
  const extra = Object.keys(body ?? {}).filter(
    key => key !== 'password' && key !== 'token'
  )
  if (extra.length) return [400, { message: 'Unexpected fields' }]
  return DELETE_OUTCOMES[body?.token ?? body?.password] ?? [204]
}
const loginTokens = body => {
  const tag = String(body?.email ?? '').split('@')[0]
  if (RECONCILE_TAG.test(tag) || ACCOUNT_TAG.test(tag))
    return reconcileTokens(tag)
  return TAGGED.test(tag) ? taggedTokens(tag) : tokens()
}
const refreshTokens = body => {
  const tag = /^fake-refresh-(.+)-\d+$/.exec(body?.refreshToken ?? '')?.[1]
  if (tag && (RECONCILE_TAG.test(tag) || ACCOUNT_TAG.test(tag)))
    return reconcileTokens(tag)
  return tag && TAGGED.test(tag)
    ? { ...tokens(), accessToken: `fake-access-token-renewed-${tag}` }
    : tokens()
}

// GET /reconciliation fixtures (docs/diseno-mobile.html 22: BAC expects
// $247.85, Agrícola $173.40 from a 13 nov base).
const checkpoint = (
  id,
  category,
  balance,
  expectedBalance,
  countedThrough
) => ({
  id,
  category,
  balance,
  expectedBalance,
  difference:
    expectedBalance === null
      ? null
      : Math.round((balance - expectedBalance) * 100) / 100,
  countedThrough,
  createdAt: countedThrough
})
const noBase = category => ({
  category,
  base: null,
  sinceBase: null,
  currentPeriodRemaining: 0
})
const bacBase = checkpoint(
  11,
  'Necesidad',
  120,
  120,
  '2026-11-13T18:08:00.000Z'
)
const agricolaBase = checkpoint(
  12,
  'Deseo',
  85,
  89.2,
  '2026-11-13T18:10:00.000Z'
)
const bacBolsa = {
  category: 'Necesidad',
  base: bacBase,
  sinceBase: { budgeted: 493.83, spent: 365.98, expectedBalance: 247.85 },
  currentPeriodRemaining: 210.5
}
const agricolaBolsa = {
  category: 'Deseo',
  base: agricolaBase,
  sinceBase: { budgeted: 390, spent: 301.6, expectedBalance: 173.4 },
  currentPeriodRemaining: 140.1
}
const netflixHint = {
  kind: 'unpaidFixedExpenses',
  category: 'Deseo',
  count: 1,
  total: 11.99,
  items: [
    {
      id: 5,
      name: 'Netflix',
      amount: 11.99,
      occurrenceDate: '2026-11-20T00:00:00.000Z'
    }
  ]
}
const reconciliation = {
  none: {
    now: '2026-11-27T15:06:00.000Z',
    bolsas: { necesidad: noBase('Necesidad'), deseo: noBase('Deseo') },
    hints: [],
    history: []
  },
  one: {
    now: '2026-11-27T15:06:00.000Z',
    bolsas: { necesidad: noBase('Necesidad'), deseo: agricolaBolsa },
    hints: [{ kind: 'pendingReview', count: 2, total: 31.5 }, netflixHint],
    history: [
      agricolaBase,
      checkpoint(2, 'Deseo', 62.3, null, '2026-10-30T19:45:00.000Z')
    ]
  },
  both: {
    now: '2026-11-27T15:06:00.000Z',
    bolsas: { necesidad: bacBolsa, deseo: agricolaBolsa },
    hints: [
      {
        kind: 'gmailDisconnected',
        status: 'Expired',
        lastSyncAt: '2026-11-26T21:05:00.000Z'
      },
      netflixHint
    ],
    history: [
      agricolaBase,
      bacBase,
      checkpoint(2, 'Deseo', 62.3, null, '2026-10-30T19:45:00.000Z'),
      checkpoint(1, 'Necesidad', 98, null, '2026-10-30T19:44:00.000Z')
    ]
  }
}
const reconcileScenario = authorization =>
  /^Bearer fake-access-token-reconcile-(none|one|both)(\.[\w-]+)?$/.exec(
    authorization ?? ''
  )?.[1] ?? 'none'
const isDeadToken = authorization => {
  const match = /^Bearer fake-access-token-dying\..+-(\d+)$/.exec(
    authorization ?? ''
  )
  return match !== null && Date.now() - Number(match[1]) > DYING_AFTER_MS
}

const routes = {
  'POST /api/auth/login': body => [201, loginTokens(body)],
  'POST /api/auth/refresh': body => [201, refreshTokens(body)],
  'POST /api/auth/logout': () => [200, {}],
  'POST /api/auth/delete-account': deleteAccount,
  // Gmail's OAuth callback: state `terms-not-accepted` is refused like the
  // backend does for a user who hasn't accepted the current terms.
  'POST /api/gmail/oauth/complete': body =>
    body?.state === 'terms-not-accepted'
      ? [403, { message: 'Terms not accepted' }]
      : [201, { outcome: 'connected' }],
  'PATCH /api/auth/profile': body => [
    200,
    { msg: 'Profile', user: { ...user, ...body } }
  ],
  'POST /api/transactions': body => [201, { id: requests.length, ...body }],
  'POST /api/salary': body => [201, { id: requests.length, ...body }],
  // Screens load these with SWR: a new user with no data yet.
  'GET /api/periods/current': () => [200, emptyCurrentPeriod],
  'GET /api/periods': () => [200, []],
  'GET /api/periods/transactions': () => [200, []],
  'GET /api/periods/salary': () => [200, []],
  'GET /api/transactions': () => [200, []],
  'GET /api/salary': () => [200, []],
  'GET /api/fixed-expenses': () => [200, []],
  'POST /api/fixed-expenses': body => [201, { id: requests.length, ...body }],
  'GET /api/review-queue/summary': () => [
    200,
    { pendingTransactions: 0, pendingSalaries: 0 }
  ],
  // Settings screens: Gmail connected, one bank we read, default prefs.
  'GET /api/gmail/connection': () => [
    200,
    {
      connected: true,
      status: 'Connected',
      lastSyncAt: '2026-10-31T18:00:00.000Z',
      autoDetectEnabled: true,
      notifyIncomeEnabled: true
    }
  ],
  'PATCH /api/gmail/connection': body => [200, body],
  'GET /api/financial-institutions': () => [
    200,
    [
      {
        id: 7,
        userId: 1,
        name: 'BAC Credomatic',
        isActive: true,
        parserKey: 'bac',
        senders: [
          {
            id: 70,
            institutionId: 7,
            emailAddress: 'notificacion@baccredomatic.com',
            createdAt: '2026-10-01T00:00:00.000Z'
          }
        ],
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z'
      }
    ]
  ],
  'GET /api/financial-institutions/supported-parsers': () => [
    200,
    [
      { key: 'bac', label: 'BAC Credomatic' },
      { key: 'agricola', label: 'Banco Agrícola' }
    ]
  ],
  'POST /api/financial-institutions': body => [
    201,
    { id: 8, userId: 1, isActive: true, senders: [], ...body }
  ],
  'GET /api/notifications/preferences': () => [
    200,
    {
      gmailReviewEmailEnabled: false,
      gmailReviewPushEnabled: true,
      fixedExpenseReminderEnabled: true,
      budgetAlertEmailEnabled: false
    }
  ],
  'PATCH /api/notifications/preferences': body => [200, body],
  // Atajo de iPhone: one token in use, one revoked; two Wallet cards.
  'GET /api/shortcuts/tokens': () => [
    200,
    [
      {
        id: 2,
        name: 'iPhone · 3 nov',
        scope: 'transactions:create',
        lastUsedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
        createdAt: '2026-11-03T15:00:00.000Z',
        revokedAt: null
      },
      {
        id: 1,
        name: 'iPhone viejo',
        scope: 'transactions:create',
        lastUsedAt: null,
        createdAt: '2026-10-20T15:00:00.000Z',
        revokedAt: '2026-11-03T14:00:00.000Z'
      }
    ]
  ],
  // Already working: the last expense arrived two hours ago.
  'GET /api/shortcuts/status': () => [
    200,
    {
      lastTransaction: {
        id: 90,
        description: 'Puma',
        amount: 25,
        date: '2026-11-11T10:38:00.000Z',
        createdAt: new Date(Date.now() - 2 * 3600_000).toISOString()
      }
    }
  ],
  'POST /api/shortcuts/tokens': body => [
    201,
    {
      id: 3,
      name: body?.name,
      token: 'prs_fake0123456789abcdef',
      createdAt: new Date().toISOString()
    }
  ],
  'GET /api/wallet-cards': () => [
    200,
    [
      {
        id: 1,
        userId: 1,
        name: 'BAC Visa',
        defaultCategory: null,
        financialInstitutionId: 7,
        institutionName: 'BAC Credomatic',
        isNew: true,
        createdAt: '2026-11-03T15:00:00.000Z',
        updatedAt: '2026-11-03T15:00:00.000Z'
      },
      {
        id: 2,
        userId: 1,
        name: 'Débito Agrícola',
        defaultCategory: 'Necesidad',
        financialInstitutionId: null,
        institutionName: null,
        isNew: false,
        createdAt: '2026-11-04T15:00:00.000Z',
        updatedAt: '2026-11-04T15:00:00.000Z'
      }
    ]
  ],
  'POST /api/auth/disable-2fa': body =>
    body?.token === '123456'
      ? [201, { msg: '2FA disabled' }]
      : [401, { message: 'Invalid 2FA code' }],
  'PATCH /api/auth/request-reset-password': () => [200, { msg: 'Sent' }],
  'POST /api/auth/logout-all': () => [200, { revoked: 2 }],
  // Account screens.
  'POST /api/auth/signup': body => [201, { id: 9, email: body?.email }],
  'POST /api/auth/resend-verification': () => [201, { msg: 'Sent' }],
  'POST /api/auth/login/verify-2fa': body =>
    body?.token === '123456'
      ? [201, tokens()]
      : [401, { message: 'Invalid 2FA code' }],
  'GET /api/auth/enable-2fa': () => [
    200,
    {
      secret: 'JBSWY3DPEHPK3PXP',
      qr: 'otpauth://totp/Prospero:ana%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Prospero'
    }
  ],
  'POST /api/auth/validate-2fa': body => [
    201,
    { verified: body?.token === '123456' }
  ]
}

const readBody = req =>
  new Promise(resolve => {
    let raw = ''
    req.on('data', chunk => (raw += chunk))
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : undefined)
      } catch {
        resolve(raw)
      }
    })
  })

createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  res.setHeader('content-type', 'application/json')

  if (path === '/__requests') return res.end(JSON.stringify(requests))

  const body = await readBody(req)
  const query = Object.fromEntries(new URL(req.url, 'http://x').searchParams)
  requests.push({ method: req.method, path, query, body, headers: req.headers })

  if (req.method === 'GET' && path === '/api/reconciliation') {
    res.statusCode = 200
    return res.end(
      JSON.stringify(
        reconciliation[reconcileScenario(req.headers.authorization)]
      )
    )
  }
  if (req.method === 'POST' && path === '/api/reconciliation/checkpoints') {
    const { bolsas } =
      reconciliation[reconcileScenario(req.headers.authorization)]
    const now = '2026-11-27T21:06:00.000Z'
    const created = ['necesidad', 'deseo']
      .filter(key => typeof body?.[key] === 'number')
      .map((key, index) =>
        checkpoint(
          100 + index,
          bolsas[key].category,
          body[key],
          bolsas[key].sinceBase?.expectedBalance ?? null,
          now
        )
      )
    res.statusCode = created.length ? 201 : 400
    return res.end(
      JSON.stringify(created.length ? created : { message: 'Empty' })
    )
  }
  if (
    req.method === 'DELETE' &&
    /^\/api\/reconciliation\/checkpoints\/\d+$/.test(path)
  ) {
    res.statusCode = 204
    return res.end()
  }

  if (isDeadToken(req.headers.authorization)) {
    res.statusCode = 401
    return res.end(JSON.stringify({ message: 'Unauthorized' }))
  }

  if (req.method === 'GET' && path === '/api/auth/profile') {
    res.statusCode = 200
    return res.end(
      JSON.stringify({
        msg: 'Profile',
        user: profileFor(req.headers.authorization)
      })
    )
  }
  if (req.method === 'POST' && path === '/api/auth/accept-terms') {
    const tag = accountTag(req.headers.authorization)
    if (tag) acceptedTerms.add(tag)
    res.statusCode = 204
    return res.end()
  }

  // Review queue confirmations: PATCH /api/transactions/:id, /api/salary/:id
  const isPatchById =
    req.method === 'PATCH' && /^\/api\/(transactions|salary)\/\d+$/.test(path)
  // Fixed expense "Pagar": POST /api/fixed-expenses/:id/pay
  const isPay =
    req.method === 'POST' && /^\/api\/fixed-expenses\/\d+\/pay$/.test(path)
  // Bank sheet: PATCH /api/financial-institutions/:id
  const isPatchInstitution =
    req.method === 'PATCH' && /^\/api\/financial-institutions\/\d+$/.test(path)
  // Reset link: POST /api/auth/reset-password/:token ("used" = spent link)
  const isReset =
    req.method === 'POST' && /^\/api\/auth\/reset-password\/[^/]+$/.test(path)
  if (isReset) {
    const used = path.endsWith('/used')
    res.statusCode = used ? 422 : 201
    return res.end(
      JSON.stringify(
        used
          ? { message: 'This action can not be done' }
          : { message: 'Password updated' }
      )
    )
  }

  // Edit sheets: DELETE /api/transactions/:id, /api/salary/:id,
  // /api/fixed-expenses/:id
  const isDeleteById =
    req.method === 'DELETE' &&
    /^\/api\/(transactions|salary|fixed-expenses)\/\d+$/.test(path)
  // Atajo de iPhone: revoke a token, edit or delete a Wallet card.
  const isRevokeToken =
    req.method === 'POST' &&
    /^\/api\/shortcuts\/tokens\/\d+\/revoke$/.test(path)
  const isWalletCard = /^\/api\/wallet-cards\/\d+$/.test(path)
  if (
    isRevokeToken ||
    (isWalletCard && ['PATCH', 'DELETE'].includes(req.method))
  ) {
    const id = Number(path.split('/')[isRevokeToken ? 4 : 3])
    res.statusCode = 200
    return res.end(
      JSON.stringify(
        isRevokeToken
          ? { id, revokedAt: new Date().toISOString() }
          : { id, ...(body ?? {}) }
      )
    )
  }
  const isPatchFixedExpense =
    req.method === 'PATCH' && /^\/api\/fixed-expenses\/\d+$/.test(path)
  const handler = isDeleteById
    ? () => [200, { id: Number(path.split('/').pop()) }]
    : isPatchById || isPatchInstitution || isPatchFixedExpense
    ? patchBody => [200, { id: Number(path.split('/').pop()), ...patchBody }]
    : isPay
    ? () => [201, { id: requests.length }]
    : routes[`${req.method} ${path}`]
  const [status, payload] = handler
    ? handler(body)
    : [404, { message: 'Not found (fake backend)' }]
  res.statusCode = status
  res.end(status === 204 ? undefined : JSON.stringify(payload))
}).listen(PORT, () => console.log(`fake backend on :${PORT}`))
