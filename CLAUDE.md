# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm** (see `pnpm-lock.yaml`, `engines.pnpm` in `package.json`).

```bash
pnpm install
pnpm dev            # next dev, http://localhost:3000
pnpm build          # next build
pnpm start          # next start

pnpm lint           # eslint on src/.vscode/test
pnpm lint:fix       # eslint --fix + prettier write
pnpm format         # prettier --check src/**/*.{ts,tsx}
pnpm format:fix     # prettier --write
pnpm build && pnpm test:e2e   # Playwright mobile smoke tests (iPhone + Pixel viewports)
```

The only tests are Playwright's (`e2e/`, `playwright.config.ts`): they run the production build
(`next start`) against `e2e/fake-backend.mjs`, a tiny stand-in API (login, profile, create
transaction; everything else 404, which pages already treat as "no data"). `smoke.spec.ts` is
the safety net for upgrades (login, add an expense); `mobile-basics.spec.ts` pins the mobile
rules (16 px gutter, ≥16 px fields, ≥44 px buttons, autofill/keyboard attributes, `lang`,
manifest). CI runs them on every PR. Locally Chromium needs system libraries; if they're
missing, run them in `mcr.microsoft.com/playwright:<version>-noble` with `--network host`.
Husky + lint-staged + commitlint run on commit/commit-msg (`.husky/`, `.commitlintrc`) —
commits must follow Conventional Commits.

## Architecture

Next.js 15 **Pages Router** (not App Router, React 18, Node 22) frontend for **Alcanza** (formerly Prospero), a personal-finance /
budgeting app that talks to `prospero-backend`. Chakra UI + Emotion for styling/theming
(`src/themes`), `next-i18next` for i18n (`public/locales`, `next-i18next.config.js`).

### Auth

NextAuth (`src/pages/api/auth/[...nextauth].ts`, config in `src/config/authConfig.ts`) backed by
the NestJS API's JWT — session token is a NextAuth JWT, not a raw backend token. `src/middleware.ts`
gates all non-API/non-static routes: redirects `/` → `/dashboard`, sends unauthenticated users to
`/auth/login`, and redirects already-authenticated users away from
`/auth/{login,register,forgot-password,verify-2fa}`. There is no CORS handling: the browser
only ever calls this app's own origin.

Login is two-step when the account has 2FA enabled: `LoginView` first calls
`POST /proxy/login`; a plain success returns `{ accessToken, accessTokenExpiresIn, refreshToken,
user }` and is handed straight to `signIn('credentials', { accessToken, refreshToken,
accessTokenExpiresIn, ... })`. `CredentialsProvider.authorize` in `authConfig.ts` never trusts
that posted token (the NextAuth callback is public): it resolves the user from `GET /auth/profile`
with it and rejects the sign-in if the backend does. A `{ requires2FA, preAuthToken }` response instead stashes `preAuthToken` in
`sessionStorage` (`PRE_AUTH_TOKEN_STORAGE_KEY` in `src/interfaces/auth.interface.ts`) and routes to
`/auth/verify-2fa` (`VerifyTwoFactorView`), which exchanges the OTP + preAuthToken via
`POST /proxy/login-verify-2fa` for the real token set before calling `signIn` the same way. Don't
confuse this with `/settings/security/2fa` — that page enables 2FA from an
already-authenticated session (the old `/profile/2fa` and `/profile/verify-2fa` URLs redirect
there); it's unrelated to the login gate. Login is email/password only (`CredentialsProvider`);
there is no Google login.

#### Legal and delete account

Design `../docs/architecture/legal-y-eliminar-cuenta.md` (ADRs 0003/0004), screens = design 23.
- `/privacidad` and `/terminos` are public (allowlisted in `src/middleware.ts`; Google's consent
  screen links to them). Their text is bilingual React in `src/components/legal/`
  (`PrivacyContent.{es,en}.tsx`, `TermsContent.{es,en}.tsx`, rendered in `LegalDoc`). Changing
  either text means bumping `LEGAL_VERSION` in `LegalDoc.tsx` **and** the backend's
  (`src/module/auth/legal.constants.ts`) to the same value — the backend's is the one that asks
  users to accept again. Linked from the login footer and Más → Legal.
- Register: `AcceptTermsCheckbox` sits right before the submit button; nothing is sent until it's
  checked, and the body carries `acceptTerms: true`.
- `TermsGate` wraps everything inside `AppShell`: while `GET auth/profile` says
  `needsTermsAcceptance`, it replaces the app with the "Antes de seguir" screen (accept →
  `POST /proxy/accept-terms` + revalidate the profile, or sign out). The front never compares
  versions itself.
- Gmail (`settings/gmail.tsx`): `GmailConsentSheet` explains what is read and kept before going to
  Google (informative only). A 403 from sync-now shows a `termsNotAccepted` toast; a 403 on
  `pages/api/gmail/callback.ts` redirects to `?gmail=error&reason=terms_not_accepted`.
- Seguridad: `DeleteAccountSheet` → `POST /proxy/delete-account` with the TOTP code (2FA on,
  sent on the sixth digit) or the password. The re-auth is the confirmation (no `ConfirmSheet`).
  204 → `signOutAndUnsubscribePush` to `/auth/login?accountDeleted=1` (banner in `LoginView`);
  401 → inline error; 400 → no password, offer to create one; 409 → sync in progress, retry
  (the code wasn't spent); 503 → Google didn't confirm the Gmail revoke, nothing deleted (with
  2FA the code is cleared: wait for the next one); 429 → too many attempts.
- e2e: `legal.spec.ts` and `delete-account.spec.ts`; `fake-backend.mjs` keys behavior off the
  email (`terms.<id>@…` hasn't accepted, `twofa.<id>@…` has 2FA) and the delete factor
  (`wrong`/`000000` → 401, `busy`/`409409` → 409, `google-down`/`503503` → 503,
  `no-password` → 400, `too-many` → 429).

#### App shell and UI conventions (mobile wave 4)

- **Shell:** `components/layouts/shell/AppShell.tsx` is mounted **once in `_app`** for the routes
  in `APP_SHELL_ROUTES` (desktop side menu; phone 56 px top bar + `BottomTabBar` with Inicio ·
  Movimientos · "+" · Fijos · Más). It persists across navigation; `ProsperoLayout` only sets
  the `<title>`, announces it to the top bar (`useSetAppShellTitle`) and renders the page
  container. A new app page must be added to `APP_SHELL_ROUTES`.
- **Colors:** use the semantic tokens in `themes/semanticTokens.ts` (`text.primary`,
  `text.secondary`, `money.incomeText`, `money.expenseText`, `status.pending`,
  `category.<Necesidad|Deseo|Ahorro>`, `bg.*`, `border.subtle`) instead of raw palette values or
  new `useColorModeValue` pairs; text tones are AA-checked in both modes.
- **Dark/light mode:** Más → "Apariencia" (Automático · Claro · Oscuro), kept by
  `hooks/useAppearance` (Chakra only stores the resolved light/dark). Keep
  `useSystemColorMode: false`: iOS reports both modes while the installed app goes to the
  background (Notification Center), which flipped the app; `components/ui/AppearanceSync`
  applies "Automático" on start and on returning to the foreground instead.
- **Movement icons:** `components/design/merchantKind.ts` picks fuel / food / coffee /
  grocery / ride from the merchant name (whole words), else the category icon; the category
  always sets the color. Use `movementIcon`/`CategoryIconBox`, not a local category map.
- **Confirmations:** never `window.confirm` — `const confirm = useConfirm()` (`ConfirmSheet`,
  provider in `_app`) and `if (!(await confirm({ title, destructive: true }))) return`.
- **Building blocks:** `BottomSheet` (bottom on phones, right on desktop), `Amount` (tabular
  figures, signed/colored by kind), `EmptyState`.
- **Quick add:** the tab bar's "+" opens `components/quick-add/QuickAddSheet` (provider in
  `AppShell`, `useOpenQuickAdd()`): expense or income, amount parsed by `parseAmount` (accepts
  `12,50`), category / income type as one-tap choices, date and description under "Más
  opciones"; posts to the existing create proxies and revalidates with `useRevalidateApi`.
- **Movimientos / Por revisar:** the "Movimientos" tab is `pages/movements.tsx` (expenses and
  income of a period in one day-grouped list, Todos · Gastos · Ingresos via shallow `?kind=`;
  rows open the edit sheet with `useEditMovement`; possible Gmail duplicates are settled there too).
  `/expenditures` and `/entries` no longer exist: they redirect to `/review` and
  `/movements?kind=income`, for push notifications already on phones.
  `pages/review.tsx` is the Gmail queue: one tap on a category confirms; the card hides at once
  and `hooks/useUndoableCommit` only sends the PATCH after the 5 s "Deshacer" window (flushed on
  leaving the screen / app going to background), so undo never needs a reverse API call.
- **First steps:** `pages/welcome.tsx` (outside the shell): pay frequency → split (presets or
  ± steppers; `components/welcome/split.ts` `adjustSplit` keeps it at exactly 100 %, which the
  backend requires) → last payment (Payroll). Entered from the dashboard's empty state ("Configurar
  mi presupuesto"). iOS launch screens: `public/splash/*` + `apple-touch-startup-image` links in
  `_document` (regenerate them if the icon or brand color changes — see Brand below).
- **Dashboard:** `components/dashboard/HomeCards` (`HomeHero`: what's left this period,
  range · days left · per day, income/spent pills; `ReviewAlertCard`; `SplitCard`; `RecentCard`
  with the latest movement) — one card each, in the design's order.
- **Pixel fidelity to `docs/diseno-mobile.html`:** icons come from `components/icons/app.tsx`
  (generated from the design's `<symbol>`s — don't use react-icons on redesigned screens);
  shared pieces in `components/design` (SegmentedControl, Chip, CategoryIconBox, MovementRow,
  DayHeader, ListCard); colors are the design's values as semantic tokens. The top bar's right
  side is set per page with `ProsperoLayout`'s `topBarTrailing` (`'avatar'` default, `'none'`
  on Más, `{ closeHref }` for sub-screens like Por revisar, which also hides the tab bar via
  `NO_TAB_BAR_ROUTES` in `AppShell`).
- **Atajo de iPhone:** `pages/settings/shortcut.tsx` (Más → Conexiones; design 18–20; `/settings/*`
  is already covered by `APP_SHELL_ROUTES`/`NO_TAB_BAR_ROUTES` by prefix). Until
  `GET /shortcuts/status` has a `lastTransaction`: white screen (`SettingsLayout surface`, which
  `AppShell`/`MobileNav` read from the shell title context) with the vertical stepper in
  `components/shortcut/ShortcutSetup` — token (copied inside the tap by `copyToClipboard.ts`,
  then masked `prs_••••…a9F2`; whole and selectable with "Copiar" if the browser refuses),
  install from `NEXT_PUBLIC_SHORTCUT_ICLOUD_URL` (build arg; unset = disabled button), the
  Shortcuts path. "Ver con capturas" only shows once a screenshot in `screenshots.ts`
  (`public/assets/shortcut/paso-N.png`) is marked available. Once working: "Funcionando", Wallet
  cards (category chosen in `WalletCardSheet`, PATCH on "Guardar"; "Eliminar tarjeta" asks with
  `useConfirm` and DELETEs it — its movements stay, and the shortcut re-registers it as "Nueva"
  if it's used again) and live tokens (revoke).
  `source: 'Shortcut'` shows as "[Apple] iPhone" in Movimientos; in Por revisar it gets the
  Apple badge, the card name and time, the `.sug` suggestion and "Recordar para …"
  (`rememberMerchant` in the PATCH).

#### Deploy

The image only gets non-secret build args (`NEXT_PUBLIC_API_URL`, `NEXTAUTH_URL`);
`NEXTAUTH_SECRET` reaches the container at runtime through `docker-compose.yml` (the deploy
job's env, from GitHub secrets) — middleware and NextAuth read it at runtime. The deploy job
deploys the commit-SHA image (`IMAGE_TAG`), tags the running one `:rollback` first, runs
`docker compose up -d --wait` against the `GET /api/health` healthcheck and rolls back if the
new container never turns healthy.

#### Server-side calls to the backend

Server code reaches the backend over the internal Docker network (`API_INTERNAL_URL`, set in
`docker-compose.yml`) and forwards the browser's IP as `X-Forwarded-For` so the backend's rate
limits are per user: wrap any new entry point that calls the backend — API routes go through
`createHandler`, `getServerSideProps` through `withClientIp`, anything else through
`runWithClientIp` (all in `src/lib/server/clientIp.ts`, server-only, not exported from `@/lib`).
Gmail's OAuth redirect lands on `pages/api/gmail/callback.ts`, which completes the flow with that
browser's session (`POST /gmail/oauth/complete`) so a consent link can't be completed by another
user.

#### Access + refresh token rotation

The backend issues short-lived (15m) access tokens plus a long-lived (30d), rotating, revocable
opaque `refreshToken` — see `docs/auth-refresh-tokens.md` for the full design (this is the
approved, implemented design, not just a proposal). The NextAuth JWT (`token`, encrypted/httpOnly,
never sent to the browser as-is) is the only place `refreshToken` and `accessTokenExpires` (an
epoch-ms timestamp) live; the `session` object exposed to client code via `useSession()` only ever
gets `session.accessToken` and `session.error` — **never** `session.refreshToken`. Don't
"fix" this by copying it over by analogy with `accessToken`; it's the one security-load-bearing
detail of this design.

- `authConfig.ts`'s `jwt` callback is the refresh engine (NextAuth v4's documented refresh-token
  rotation recipe): on a fresh `signIn` it seeds `token.accessToken`/`refreshToken`/
  `accessTokenExpires` from the `user` object `authorize` returned; on every subsequent call it
  either returns the token as-is (more than `REFRESH_MARGIN_MS` — 360 s: one 300 s
  `SessionProvider` poll plus 60 s — before `accessTokenExpires`) or calls
  `refreshAccessToken(token)`, which `POST`s `/proxy/refresh-token` with the current
  `refreshToken`, rotates all three fields from the response, and — on failure (dead/revoked
  refresh token) — sets `token.error = 'RefreshAccessTokenError'` instead of throwing, so NextAuth's
  session handling doesn't crash; it just carries a session marked invalid.
- `<SessionWatcher />` (`src/components/ui/SessionWatcher.tsx`, mounted in `_app.tsx` inside
  `SessionProvider`) is a client-side effect watching `useSession()` that force-signs-out
  (`signOut({ callbackUrl: '/auth/login' })`) as soon as `session.error === 'RefreshAccessTokenError'`.
  `middleware.ts` additionally treats `token?.error` the same as "no token" (both for gating
  protected pages *and* for not redirecting an errored session away from `/auth/login`, which
  would otherwise infinite-loop against the SSR guard below), so a dead session can't get a page
  render before the watcher fires.
- `refreshAccessToken` de-duplicates concurrent refreshes of the same refresh token through a
  `globalThis` map (not a module-level one: each Pages Router entry gets its own module
  instance) — keep it; it's what stops two callers from redeeming one rotating token.
- In the browser, `localApiService` retries a request that carried an `Authorization` header
  **once** after a 401: it reads the current session with `getSession()` (whose `jwt` callback
  renews the token) and resends only if the token changed. That covers `useApi` reads and the
  mutations alike — don't add per-call retries on top.
- The only page with a session-dependent `getServerSideProps` is `settings/security/2fa.tsx`;
  it uses the shared `getValidSession(req, res)` helper (`src/lib/session.ts`, server-only —
  import it as `@/lib/session`, never through `@/lib`), which wraps `getServerSession` and returns
  a ready-to-return `{ redirect: { destination: '/auth/login', ... } }` when `session.error` is
  set: `const { session, redirect } = await getValidSession(req, res); if (redirect) return
  redirect`. Any new SSR page that needs the session must use it.
- Explicit "cerrar sesión" actions (`more.tsx`, `settings/security.tsx`, `MobileNav.tsx`) call
  `signOutAndUnsubscribePush(session?.accessToken, opts)` (`src/lib/signOutAndUnsubscribePush.ts`),
  which best-effort unsubscribes this browser from Web Push (bounded by a timeout, errors
  swallowed) and then calls NextAuth's `signOut()` — so the next user of the same browser
  doesn't get the previous user's pushes. Use it for any new explicit logout button.
  Server-side revocation happens automatically via `authConfig.ts`'s `events.signOut`, which `POST`s `/proxy/logout` with the session's refresh token so it can't be
  replayed after the user logs out.
- The `jwt`/`logout` callbacks call this app's own `/api/proxy/refresh-token` and
  `/api/proxy/logout` routes (not the backend directly) via an absolute self-URL built from
  `NEXTAUTH_URL_INTERNAL`/`NEXTAUTH_URL` (same env vars `getSession({ req })` already relies on
  for its own self-fetch, documented in `.env.example`) — required since this code runs
  server-side with no browser `document` to resolve a relative URL against.

### API proxy pattern

There are two ways a page reaches `prospero-backend`, and which one to use depends on where the
call happens:

- **Client-side / interactive actions** (form submits, button clicks) go through Next.js API
  routes under `src/pages/api/proxy/*` (e.g. `create-transaction.ts`, `update-transaction.ts`,
  `create-salary.ts`, `login.ts`), each a thin `createHandler(HttpMethod.X, serviceFn)`
  (`src/lib/createHandler`) wrapping a function from `src/services/*` that calls the backend with
  `externalApiService` (`NEXT_PUBLIC_API_URL`). `createHandler` binds exactly one HTTP method per
  file and merges the Next.js route's own query string into the params the service function
  receives — that's how e.g. `update-transaction.ts`/`delete-transaction.ts` get an `id` (called
  as `/proxy/update-transaction?id=123`) without a dynamic route file. Add new backend
  integrations by adding a service function plus a matching proxy route, following this pattern.
  **The client component calling the proxy must pass its own `Authorization` header explicitly**
  (`useSession()` → `Bearer ${session?.accessToken}`) — the proxy route has no session of its
  own, it only forwards whatever header the browser sent it. Forgetting this is a real bug we hit
  twice (pages silently 401'd with no visible error until `createHandler`'s error
  handling was also fixed to stop swallowing the real status/message — see git history).
  `apiService.ts`'s `HttpError` class carries the real upstream status end-to-end through this
  chain; don't go back to throwing plain `Error`s there.
- **Every screen loads its data client-side with SWR** — `dashboard`, `movements`, `review`,
  `fixed-expenses`, `more`, the `settings/*` screens (and the sidebar's pending badge) use
  `useApi(path, query)` from
  `src/lib/useApi.ts`, which GETs `/api/proxy/read/<path>`: a read-only pass-through with a
  closed allowlist of backend paths (`pages/api/proxy/read/[...path].ts`). Those pages only have
  `getStaticProps` for translations (the middleware guards them), so navigating, switching
  periods (`setPeriod` is shallow) and saving never go through the server. After a mutation they
  call `useRevalidateApi()(...prefixes)` (e.g. `'periods', 'transactions', 'review-queue'`);
  deletes first drop the row with `useUpdateApiCache()` and the revalidation restores it if the
  request failed. The SWR cache is **in memory only** and scoped to the signed-in user
  (`components/ui/UserScopedSWR.tsx` in `_app`) — never persist it. First load shows the page's
  skeleton (`getPageSkeleton`), not its empty state.
- **`getServerSideProps`** remains only on `settings/security/2fa.tsx` (it creates a fresh 2FA
  secret per visit, calling `src/services/2fa.ts` directly — no proxy hop on the server) and on
  `auth/reset-password/[token].tsx` (translations only). Every other page is SSG
  (`getStaticProps` for translations); `/settings` redirects to `/more` and `/profile` to
  `/settings/profile` (`next.config.js` `redirects`).

### Web Push notifications

Standard Web Push (VAPID, **not** Firebase). Pieces:

- `src/sw.ts` — the service worker, built by **Serwist** (`@serwist/next`, configured in
  `next.config.js`) into `public/sw.js` — the same URL next-pwa used, so existing push
  subscriptions survive. Handles `push` (JSON payload `{ title, body, url, tag }`, tolerant of
  empty/malformed payloads) and `notificationclick` (focuses + navigates an existing same-origin
  tab, or opens one; non-same-origin `url`s fall back to `/dashboard`). Caching: Serwist's
  `defaultCache` for static assets, but every cache that would hold user data (`next-data`,
  `apis`, `pages*`, `others`) is `NetworkOnly`, and those caches are deleted on activate. Offline
  navigations fall back to the precached `/_offline` page. Precache from `public/` is limited to
  `icons/`, `manifest.json`, `favicon.ico` (never `assets/`), listed in `next.config.js`'s
  `additionalPrecacheEntries` with an md5-of-content revision computed at build time — Serwist
  ignores `globPublicPatterns` once `additionalPrecacheEntries` is set, so don't move them back
  there. A new file the app shell needs offline must be added to that list. `skipWaiting: false`:
  `components/ui/ServiceWorkerUpdater.tsx` registers the worker and, when a new one is waiting,
  shows a "new version" toast; accepting posts SKIP_WAITING and reloads once it takes control.
  `@serwist/next` is ESM-only — `next.config.js` `require`s it, which needs Node 22.12+.
- `src/lib/webPush.ts` — browser-side logic: support/iOS/standalone detection, VAPID key
  decoding, subscribe/unsubscribe against the proxies, typed `PushSubscriptionError` codes.
- `src/hooks/usePushSubscription.ts` — React state over that lib (availability, permission,
  `isSubscribed`, `enable`/`disable`); consumed by `pages/settings/notifications.tsx`
  (this device's toggle) and `pages/more.tsx` (the row's summary).
- Proxies `push-vapid-public-key` (GET, no auth; `publicKey: null` means the server has no VAPID
  configured), `push-subscribe` and `push-unsubscribe` (POST, Bearer) → `services/notifications.ts`.
- Product rule: while the user has push active on any device, the backend sends the Gmail
  "items to review" alert by push instead of email (falls back to email only if push fails).

**Testing locally:** Serwist is disabled under `NODE_ENV=development`, so `pnpm dev` has no
service worker and the toggle shows the "no service worker" state. Use `pnpm build && pnpm start`
instead; browsers allow push on `http://localhost` without HTTPS (any other host needs HTTPS).
iOS/iPadOS Safari only exposes push to the Home-Screen-installed app (iOS 16.4+).

### Structure

- `src/pages/` — routed pages: `auth/*` (login/register/forgot-password/verify-2fa/
  verify-account/reset-password), `dashboard`, `movements` (income and expenses), `review` (Gmail
  queue), `fixed-expenses` (recurring costs — CRUD plus a "mark as paid" action that generates a
  `Transaction`, see `prospero-backend/CLAUDE.md`'s `fixed-expenses` module), `more` ("Más"),
  `settings/*` (profile, budget, notifications, gmail, shortcut, security, security/2fa),
  `welcome`, `privacidad`/`terminos` (public), `budget-calculator`, `goals` ("Metas: próximamente" — the spec marks savings goals
  as post-MVP; nothing hardcoded is shown), `_offline`, `500`. All are static (`getStaticProps`
  for translations) and fetch per-user data in the browser — see "API proxy pattern" for the two
  exceptions.
- `src/components/views/` — the `auth` screens' view components; the other features live in
  their own folder under `src/components/` (`dashboard`, `movements`, `settings`, `quick-add`, …),
  separate from `components/ui` (design-system primitives) and `components/layouts`.
- `src/services/` — backend-calling functions, either wrapped by a proxy route or called
  directly from `getServerSideProps`: `2fa.ts`, `budgetCalculator.ts`, `userService.ts`,
  `request-profile.ts` (`updateProfile`), `login.ts`, `salary.ts`, `transactions.ts`, `fixedExpenses.ts`,
  `notifications.ts` (preferences + Web Push subscriptions), among others.
- `src/lib/` — shared non-React helpers (`apiService`, `createHandler`, `session`, `webPush`,
  `signOutAndUnsubscribePush`, …).
- `src/hooks`, `src/interfaces`, `src/types`, `src/enums` — shared frontend-only types/enums
  (e.g. `HttpMethod`) and hooks (e.g. `usePushSubscription`).
- `src/sw.ts` — service worker source, built into `public/sw.js` by Serwist (see Web Push
  above). `public/sw.js` is build output (gitignored).
- `src/themes/fonts/` — Montserrat variable (OFL, the same latin file the design embeds, so
  550/650 weights render as designed), loaded with `next/font/local` in `themes/fonts.tsx`
  (not `next/font/google`: the build must not depend on reaching Google).

### Brand

The user-facing name is **Alcanza**; repos, package names, routes, storage keys and
identifiers (`ProsperoLayout`, `prospero:*`) keep "Prospero" on purpose. The one visible
exception is the iPhone shortcut's name, "Prospero · Guardar gasto" (locales `settings.shortcut`):
it must match the published iCloud shortcut, so rename both together.
- Master logo: `scripts/icon-source.svg` (512 px rounded square #5352ED, white 300° ring with a
  dot in the gap). `node scripts/generate-icons.js` (sharp) regenerates `public/icons/*`
  (maskable and apple-touch-icon = same glyph on a full-bleed square), `public/favicon.ico` and
  `public/splash/*` (same sizes as `IOS_SPLASH` in `_document`).
- In the app the logo is `components/ui/Brand` (inline glyph + "alcanza" wordmark,
  Montserrat 700, -0.03em); `BrandGlyph` is the glyph alone.
- `public/brand/email-logo.png` (400 px, shown at 200 px) is the backend emails' logo; regenerate
  with `node scripts/generate-email-logo.mjs` inside the Playwright image (it needs Chromium to
  render the repo's Montserrat). Public: the middleware skips any path with a dot.

### Related repo

Password-reset emails sent by the backend link to the separate `prosper-change-password` app
(a standalone Vite SPA), not a page in this Next.js app.
