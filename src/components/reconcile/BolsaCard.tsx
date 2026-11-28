import { CalendarRepeatIcon } from '@/components/icons/app'
import { AmountField } from '@/components/quick-add/fields'
import { formatMoney } from '@/lib/formatMoney'
import type {
  BolsaKey,
  BolsaView,
  ReconciliationHint
} from '@/services/reconciliation'
import { Box, Button, Flex, Grid, Text } from '@chakra-ui/react'
import { useTranslation } from 'next-i18next'
import NextLink from 'next/link'
import { useRouter } from 'next/router'
import type { ReactNode } from 'react'

import { differenceTone } from './diff'
import {
  BolsaIcon,
  DifferencePill,
  formatCheckpointDay,
  tabular
} from './pieces'

type BolsaHint = Extract<
  ReconciliationHint,
  { kind: 'unpaidFixedExpenses' | 'extraIncome' | 'sameDayAfterBase' }
>

/** .bz-hint: one clue inside the bolsa, with its shortcut to fix it. */
const HintRow = ({
  children,
  href,
  action
}: {
  children: ReactNode
  href?: string
  action?: string
}) => (
  <Flex
    align="center"
    gap="10px"
    minH="44px"
    mt="2px"
    fontSize="12.5px"
    lineHeight="1.4"
    color="text.primary"
    borderTopWidth="1px"
    borderColor="border.subtle"
  >
    <CalendarRepeatIcon
      boxSize="18px"
      color="text.secondary"
      flex="none"
      aria-hidden
    />
    <Text as="span" sx={tabular}>
      {children}
    </Text>
    {href && action && (
      <Flex
        as={NextLink}
        href={href}
        ml="auto"
        flex="none"
        align="center"
        minH="44px"
        color="brand.text"
        fontWeight={650}
        fontSize="13px"
      >
        {action}
      </Flex>
    )}
  </Flex>
)

/** One account = one bolsa (docs/diseno-mobile.html 22 · .card.bz). */
export const BolsaCard = ({
  bolsaKey,
  bolsa,
  hints,
  value,
  onChange,
  isInvalid,
  difference,
  isOpposite,
  onRegisterExpense
}: {
  bolsaKey: BolsaKey
  bolsa: BolsaView
  hints: BolsaHint[]
  /** What's typed in the balance field. */
  value: string
  onChange: (_value: string) => void
  isInvalid: boolean
  /** Typed − expected in cents; null while there's nothing to compare. */
  difference: number | null
  /** The two accounts differ by the same amount, in opposite directions. */
  isOpposite: boolean
  onRegisterExpense: (_amount: number) => void
}) => {
  const { t } = useTranslation('reconcile')
  const { locale } = useRouter()
  const money = (amount: number) => formatMoney(amount, locale)
  const account = t(`bolsa.${bolsaKey}.account`)
  const { base, sinceBase } = bolsa
  const tone = difference === null ? null : differenceTone(difference)
  // Matches: nothing to explain. Opposite: only the expected total, the
  // warning on top says what happened.
  const showBreakdown = sinceBase !== null && tone !== 'ok' && !isOpposite
  const hasBase = base !== null && sinceBase !== null

  return (
    <Flex
      as="section"
      aria-label={t(`bolsa.${bolsaKey}.name`)}
      direction="column"
      gap="6px"
      bg="bg.surface"
      borderRadius="20px"
      py="12px"
      px="14px"
      sx={{ '& > *': { flex: 'none' } }}
    >
      <Flex align="center" gap="12px" mb="4px">
        <BolsaIcon category={bolsa.category} />
        <Text
          as="h2"
          flex={1}
          minW={0}
          fontSize="14.5px"
          fontWeight={650}
          color="text.primary"
        >
          <Box
            as="span"
            display="inline-block"
            boxSize="9px"
            borderRadius="full"
            bg={`category.${bolsa.category}`}
            mr="6px"
            aria-hidden
          />
          {t(`bolsa.${bolsaKey}.name`)}
        </Text>
      </Flex>

      {hasBase && isOpposite && (
        <Flex
          justify="space-between"
          fontSize="13px"
          fontWeight="bold"
          color="text.primary"
          py="2px"
        >
          <span>{t('expected')}</span>
          <Text as="b" fontWeight={650} sx={tabular}>
            {money(sinceBase.expectedBalance)}
          </Text>
        </Flex>
      )}

      {showBreakdown && base && (
        <>
          <Grid templateColumns="1fr 1fr 1fr auto" gap="6px">
            {[
              [
                t('eq.base', {
                  date: formatCheckpointDay(base.countedThrough, locale)
                }),
                base.balance
              ],
              [t('eq.budgeted'), sinceBase.budgeted],
              [t('eq.spent'), sinceBase.spent],
              [t('eq.expected'), sinceBase.expectedBalance]
            ].map(([label, amount], index) => (
              <Box
                key={index}
                fontSize="11px"
                color="text.secondary"
                whiteSpace="nowrap"
              >
                {label}
                <Text
                  as="b"
                  display="block"
                  fontSize="13px"
                  fontWeight={index === 3 ? 'bold' : 650}
                  color="text.primary"
                  mt="1px"
                  sx={tabular}
                >
                  {money(Number(amount))}
                </Text>
              </Box>
            ))}
          </Grid>
          <Text fontSize="12.5px" color="text.secondary">
            {t('split.current')}{' '}
            <Text as="b" fontWeight={650} color="text.primary" sx={tabular}>
              {money(bolsa.currentPeriodRemaining)}
            </Text>{' '}
            · {t('split.before')}{' '}
            <Text as="b" fontWeight={650} color="text.primary" sx={tabular}>
              {money(sinceBase.expectedBalance - bolsa.currentPeriodRemaining)}
            </Text>
          </Text>
        </>
      )}

      <Flex
        align="center"
        justify="space-between"
        gap="8px"
        mt="2px"
        fontSize="13px"
        fontWeight="semibold"
        color="text.primary"
      >
        <span>{hasBase ? t('available') : t('askFirst', { account })}</span>
        {difference !== null && tone && (
          <DifferencePill tone={tone}>
            {tone === 'ok'
              ? t('pill.ok')
              : t(`pill.${tone}`, {
                  amount: money(Math.abs(difference) / 100)
                })}
          </DifferencePill>
        )}
      </Flex>

      <AmountField
        compact
        value={value}
        onChange={onChange}
        label={t('amountLabel', { account })}
        error={isInvalid ? t('invalidAmount') : null}
      />

      {showBreakdown &&
        hints.flatMap(hint =>
          hint.kind === 'unpaidFixedExpenses'
            ? hint.items.map(item => (
                <HintRow
                  key={`fixed-${item.id}`}
                  href="/fixed-expenses"
                  action={t('hint.mark')}
                >
                  {t('hint.unpaidFixed', {
                    name: item.name,
                    amount: money(item.amount)
                  })}
                </HintRow>
              ))
            : [
                <HintRow key={hint.kind}>
                  {t(
                    hint.kind === 'extraIncome'
                      ? 'hint.extraIncome'
                      : 'hint.sameDay',
                    { count: hint.count, amount: money(hint.total) }
                  )}
                </HintRow>
              ]
        )}

      {showBreakdown && tone === 'less' && difference !== null && (
        <Button
          variant="line"
          size="ctaSm"
          h="40px"
          minH="40px"
          mt="4px"
          onClick={() => onRegisterExpense(Math.abs(difference) / 100)}
        >
          {t('registerExpense')}
        </Button>
      )}

      {tone === 'more' && (
        <Text textStyle="help" mt="8px" mx="2px">
          {t('savingsHelp')}
        </Text>
      )}
    </Flex>
  )
}
