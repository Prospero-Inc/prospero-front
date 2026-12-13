import { getTodayLocalDate } from '@/lib'
import { useApi } from '@/lib/useApi'
import { useEffect, useState } from 'react'

/** Lets the current screen's own requests go first. */
const PREFETCH_DELAY_MS = 1000

// Fetched once in the background; each screen refreshes its own data when
// it mounts, so these don't need to follow focus or reconnects.
const ONCE = { revalidateOnFocus: false, revalidateOnReconnect: false }

/**
 * Loads the other tabs' data into the SWR cache after the app opens, with
 * the same keys their pages use, so switching tabs paints real data at once
 * instead of a skeleton while the backend answers (every request crosses to
 * the server and its database, which is slow).
 */
export const PrefetchTabs = () => {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), PREFETCH_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [])
  const when = (path: string) => (ready ? path : null)

  // Inicio
  useApi(when('periods/current'), undefined, ONCE)
  useApi(when('shortcuts/status'), undefined, ONCE)
  // Movimientos (no ?period= → the current period)
  useApi(when('periods/transactions'), undefined, ONCE)
  useApi(when('periods/salary'), undefined, ONCE)
  useApi(when('periods'), undefined, ONCE)
  // Fijos
  useApi(when('fixed-expenses'), { today: getTodayLocalDate() }, ONCE)
  // Más (and Inicio)
  useApi(when('auth/profile'), undefined, ONCE)
  useApi(when('gmail/connection'), undefined, ONCE)
  useApi(when('shortcuts/tokens'), undefined, ONCE)
  return null
}
