import { needsGmailReconnect } from '@/lib/gmailConnection'
import type { GmailConnectionStatus } from '@/services/gmail'
import type { ShortcutStatus } from '@/services/shortcuts'

// Inicio's "Conexiones" card (docs/diseno-mobile.html, 21): one row per
// automatic source the user ever set up, nothing for the ones they don't use.

export type ConnectionRow =
  | { kind: 'gmail'; isOk: boolean; lastSyncAt: string | null }
  | {
      kind: 'shortcut'
      receivedAt: string
      description: string | null
      amount: number
    }

export const connectionRows = (
  gmail: GmailConnectionStatus | undefined,
  shortcut: ShortcutStatus | undefined
): ConnectionRow[] => {
  const rows: ConnectionRow[] = []
  if (gmail && gmail.status !== 'Disconnected')
    rows.push({
      kind: 'gmail',
      isOk: !needsGmailReconnect(gmail),
      lastSyncAt: gmail.lastSyncAt
    })
  const last = shortcut?.lastTransaction
  if (last)
    rows.push({
      kind: 'shortcut',
      receivedAt: last.createdAt,
      description: last.description,
      amount: last.amount
    })
  return rows
}

const DAY_MS = 24 * 60 * 60 * 1000
const startOfLocalDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

/** "ayer, 3:05 p. m." / "hoy, …" / "29 oct, …" by the device's local day. */
export const formatDayAndTime = (
  iso: string,
  locale: string,
  now: number = Date.now()
): string => {
  const date = new Date(iso)
  // Rounded: a DST change makes a local day 23 or 25 h long.
  const days = Math.round(
    (startOfLocalDay(date) - startOfLocalDay(new Date(now))) / DAY_MS
  )
  const day =
    days === 0 || days === -1
      ? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
          days,
          'day'
        )
      : new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
          .format(date)
          .replace('.', '')
  const time = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  })
    .format(date)
    // Keeps "3:05 p. m." on one line.
    .replace(/ /g, '\u00a0')
  return `${day}, ${time}`
}
