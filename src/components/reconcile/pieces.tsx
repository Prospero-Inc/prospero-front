import { IconBox } from '@/components/design/settings'
import { AlertIcon, CardIcon } from '@/components/icons/app'
import { formatMoney } from '@/lib/formatMoney'
import type { BolsaCategory } from '@/services/reconciliation'
import { Box, Flex, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'

import type { DifferenceTone } from './diff'

// Small pieces of docs/diseno-mobile.html 22 (.bz-*, .warn) shared by the
// bolsa cards, the confirmation sheet and the history.

export const tabular = { fontVariantNumeric: 'tabular-nums' }

/** "+$12.00" / "−$12.00" / "$0.00" from cents. */
export const signedMoney = (cents: number, locale?: string): string =>
  `${cents > 0 ? '+' : cents < 0 ? '−' : ''}${formatMoney(
    Math.abs(cents) / 100,
    locale
  )}`

/** Checkpoints are El Salvador wall clock in UTC fields: read them as UTC
 * so every device shows the time it was typed. */
export const formatCheckpointDay = (iso: string, locale?: string): string =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  })
    .format(new Date(iso))
    .replace('.', '')

export const formatCheckpointDayAndTime = (
  iso: string,
  locale?: string
): string =>
  `${formatCheckpointDay(iso, locale)}, ${new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC'
  })
    .format(new Date(iso))
    // Keeps "6:10 p. m." on one line.
    .replace(/ /g, ' ')}`

/** .cat with the account card icon in its category's colors. */
export const BolsaIcon = ({
  category,
  small = false
}: {
  category: BolsaCategory
  small?: boolean
}) => (
  <IconBox
    size={small ? '32px' : '40px'}
    bg={`tint.${category}`}
    color={`category.${category}`}
    icon={<CardIcon boxSize={small ? '16px' : '20px'} aria-hidden />}
  />
)

const PILL_COLORS: Record<DifferenceTone, { bg: string; color: string }> = {
  ok: { bg: 'reconcile.okBg', color: 'reconcile.okText' },
  less: { bg: 'danger.bg', color: 'danger.text' },
  more: { bg: 'status.pendingBg', color: 'reconcile.moreText' }
}

/** .bz-pill: the difference in words, never only a color. */
export const DifferencePill = ({
  tone,
  children
}: {
  tone: DifferenceTone
  children: ReactNode
}) => (
  <Text
    as="span"
    display="inline-flex"
    alignItems="center"
    h="26px"
    px="10px"
    borderRadius="13px"
    fontSize="12px"
    fontWeight="bold"
    whiteSpace="nowrap"
    flex="none"
    bg={PILL_COLORS[tone].bg}
    color={PILL_COLORS[tone].color}
    sx={tabular}
  >
    {children}
  </Text>
)

/** .warn: orange note with an alert icon. */
export const Warn = ({ children }: { children: ReactNode }) => (
  <Flex
    gap="10px"
    bg="notice.bg"
    borderRadius="12px"
    py="10px"
    px="12px"
    fontSize="12.5px"
    lineHeight="1.4"
    color="text.primary"
  >
    <AlertIcon
      boxSize="18px"
      color="status.pending"
      flex="none"
      mt="1px"
      aria-hidden
    />
    <Box as="span">{children}</Box>
  </Flex>
)
