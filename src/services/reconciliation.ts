import { HttpMethod } from '@/enums'
import { externalApiService } from '@/lib'
import { Params } from '@/types'

// Cuadrar con el banco (docs/architecture/cuadrar-con-banco.md §7). Each
// account is one bolsa: BAC = Necesidad, Agrícola = Deseo.

export type BolsaKey = 'necesidad' | 'deseo'
export type BolsaCategory = 'Necesidad' | 'Deseo'

export interface CheckpointView {
  id: number
  category: BolsaCategory
  balance: number
  /** null on a bolsa's first checkpoint (its starting point). */
  expectedBalance: number | null
  /** balance − expectedBalance; null on the first checkpoint. */
  difference: number | null
  /** El Salvador wall clock in UTC fields. */
  countedThrough: string
  createdAt: string
}

export interface BolsaView {
  category: BolsaCategory
  /** null = this bolsa was never reconciled. */
  base: CheckpointView | null
  sinceBase: {
    budgeted: number
    spent: number
    expectedBalance: number
  } | null
  currentPeriodRemaining: number
}

export type ReconciliationHint =
  | {
      kind: 'gmailDisconnected'
      status: 'Disconnected' | 'Expired' | 'Revoked'
      lastSyncAt: string | null
    }
  | { kind: 'pendingReview'; count: number; total: number }
  | {
      kind: 'unpaidFixedExpenses'
      category: BolsaCategory
      count: number
      total: number
      items: {
        id: number
        name: string
        amount: number
        occurrenceDate: string
      }[]
    }
  | {
      kind: 'extraIncome'
      category: BolsaCategory
      count: number
      total: number
    }
  | { kind: 'unconvertedBankEmails'; count: number; total: number | null }
  | { kind: 'possibleDuplicatesUnresolved'; count: number; total: number }
  | {
      kind: 'sameDayAfterBase'
      category: BolsaCategory
      count: number
      total: number
    }

/** `GET /reconciliation`. */
export interface ReconciliationView {
  now: string
  bolsas: Record<BolsaKey, BolsaView>
  /** gmailDisconnected first. */
  hints: ReconciliationHint[]
  /** Last 10 of both bolsas, newest first. */
  history: CheckpointView[]
}

/** `POST /reconciliation/checkpoints`: available balance of each account
 * typed today; at least one. */
export type CreateCheckpointsData = Partial<Record<BolsaKey, number>>

const createBalanceCheckpoints = async (
  data: CreateCheckpointsData,
  params: Params | unknown
): Promise<unknown> => {
  const { lang, authorization } = params as Params
  return await externalApiService.request({
    method: HttpMethod.POST,
    endPoint: '/reconciliation/checkpoints',
    data,
    headers: {
      'x-lang': `${lang}`,
      Authorization: authorization
    }
  })
}

const deleteBalanceCheckpoint = async (
  _ignore: unknown,
  params: Params | unknown
): Promise<unknown> => {
  const { lang, authorization, id } = params as Params & { id: string }
  return await externalApiService.request({
    method: HttpMethod.DELETE,
    // Number(): a non-numeric id becomes NaN (backend 400), never a path segment like "..".
    endPoint: `/reconciliation/checkpoints/${Number(id)}`,
    headers: {
      'x-lang': `${lang}`,
      Authorization: authorization
    }
  })
}

export { createBalanceCheckpoints, deleteBalanceCheckpoint }
