import type { GmailConnectionStatus } from '@/services/gmail'

/** Google invalidated the token: it was connected and now must be
 * reconnected (as opposed to never connected / disconnected on purpose). */
export const needsGmailReconnect = (
  connection: Pick<GmailConnectionStatus, 'status'> | null | undefined
): boolean =>
  connection?.status === 'Expired' || connection?.status === 'Revoked'
