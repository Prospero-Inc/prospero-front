import { parseAmount } from '@/components/quick-add/parseAmount'

// Pure rules of "Cuadrar con el banco" (docs/architecture/cuadrar-con-banco.md
// §7.4), in whole cents so 0.1 + 0.2 never leaves a phantom difference.

/** Same cap as the API's DTO. */
const MAX_BALANCE = 10_000_000

export const toCents = (amount: number): number => Math.round(amount * 100)

/** What the user typed as an account's available balance: like a quick-add
 * amount, but $0 is a real balance. null = empty or not an amount. */
export const parseBalance = (input: string): number | null => {
  if (/^0+([.,]0{1,2})?$/.test(input.trim())) return 0
  const value = parseAmount(input)
  return value !== null && value <= MAX_BALANCE ? value : null
}

/** Typed balance − expected, in cents; null while there's nothing to
 * compare (no starting point yet, or nothing typed). */
export const differenceCents = (
  expected: number | null,
  typed: number | null
): number | null =>
  expected === null || typed === null
    ? null
    : toCents(typed) - toCents(expected)

export type DifferenceTone = 'ok' | 'less' | 'more'

export const differenceTone = (cents: number): DifferenceTone =>
  cents === 0 ? 'ok' : cents < 0 ? 'less' : 'more'

/** One account has $X more and the other $X less (±$0.01): most likely an
 * expense in the wrong bolsa or money moved between accounts. */
export const areOpposite = (a: number | null, b: number | null): boolean =>
  a !== null &&
  b !== null &&
  a !== 0 &&
  b !== 0 &&
  Math.sign(a) !== Math.sign(b) &&
  Math.abs(a + b) <= 1
