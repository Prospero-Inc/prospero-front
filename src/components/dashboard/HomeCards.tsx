import { movementIcon } from '@/components/design'
import {
  AlertIcon,
  AppleIcon,
  ChevronRightIcon,
  MailIcon
} from '@/components/icons/app'
import { formatMoney } from '@/lib/formatMoney'
import { formatRelativeTime } from '@/lib/formatRelativeTime'
import type { PeriodRecentTransaction, PeriodSummary } from '@/services/periods'
import type { ReviewQueueSummary } from '@/services/reviewQueue'
import type { BudgetCategory } from '@/services/transactions'
import { Box, Button, Flex, Link, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'next-i18next'
import NextLink from 'next/link'
import { useRouter } from 'next/router'
import type { ReactNode } from 'react'

import { type ConnectionRow, formatDayAndTime } from './connections'
import { formatPeriodRange, formatRelativeDay } from './periodText'

// Inicio, as drawn in docs/diseno-mobile.html (01): hero with what's left,
// compact review alert, split bars, latest movement. Sizes, radii and
// colors are the design's own.

const money = (value: number, locale?: string) => formatMoney(value, locale)
const tabular = { fontVariantNumeric: 'tabular-nums' }

export const HomeHero = ({ period }: { period: PeriodSummary }) => {
  const { t } = useTranslation('common')
  const { locale = 'es' } = useRouter()
  const isOver = period.balance < 0
  const daysLeft = period.estimatedDaysRemaining
  const overdue = daysLeft !== null && daysLeft < 0

  const parts = [
    formatPeriodRange(period, locale),
    daysLeft === null
      ? null
      : overdue
      ? t('dashboard.home.paymentDue')
      : daysLeft === 0
      ? t('dashboard.home.payday')
      : t('dashboard.home.daysLeft', { count: daysLeft }),
    !isOver && daysLeft !== null && daysLeft > 0
      ? t('dashboard.home.perDay', {
          amount: money(Math.floor(period.balance / daysLeft), locale).replace(
            /\.00$/,
            ''
          )
        })
      : null
  ].filter(Boolean)

  return (
    <Box bg="hero.bg" color="white" borderRadius="24px" p="18px" pb="16px">
      <Text fontSize="13px" fontWeight="medium" opacity={0.85}>
        {t(isOver ? 'dashboard.home.over' : 'dashboard.home.left')}
      </Text>
      <Text
        as="p"
        fontSize="40px"
        fontWeight="bold"
        letterSpacing="-0.02em"
        lineHeight="1.15"
        my="2px"
        sx={tabular}
      >
        {money(Math.abs(period.balance), locale)}
      </Text>
      {parts.length > 0 && (
        <Text fontSize="13px" opacity={0.9}>
          {parts.join(' · ')}
        </Text>
      )}
      <Flex gap="10px" mt="14px">
        {[
          { label: t('dashboard.home.income'), value: period.income },
          { label: t('dashboard.home.spent'), value: period.totalSpent }
        ].map(pill => (
          <Box
            key={pill.label}
            flex={1}
            bg="whiteAlpha.300"
            sx={{ backgroundColor: 'rgba(255,255,255,.14)' }}
            borderRadius="14px"
            py="9px"
            px="12px"
          >
            <Text fontSize="11.5px" opacity={0.85}>
              {pill.label}
            </Text>
            <Text fontSize="16px" fontWeight={650} mt="2px" sx={tabular}>
              {money(pill.value, locale)}
            </Text>
          </Box>
        ))}
      </Flex>
    </Box>
  )
}

type AlertTone = 'pending' | 'danger'

const ALERT_TONES: Record<
  AlertTone,
  { bg: string; iconBg: string; icon: string; solid: string }
> = {
  pending: {
    bg: 'status.pendingBg',
    iconBg: 'alert.iconBg',
    icon: 'status.pendingSolid',
    solid: 'status.pendingSolid'
  },
  danger: {
    bg: 'danger.bg',
    iconBg: 'danger.iconBg',
    icon: 'danger.text',
    solid: 'danger.solid'
  }
}

/** design .alert (pending) / .alert.err (danger); the action is a link
 * (`href`) or a button (`onClick`). */
export const AlertCard = ({
  tone,
  icon,
  title,
  hint,
  href,
  onClick,
  action
}: {
  tone: AlertTone
  icon: ReactNode
  title: string
  hint: string
  href?: string
  onClick?: () => void
  action: string
}) => {
  const colors = ALERT_TONES[tone]
  return (
    <Flex
      align="center"
      gap="12px"
      bg={colors.bg}
      borderRadius="16px"
      py="12px"
      px="14px"
    >
      <Box
        w="36px"
        h="36px"
        borderRadius="12px"
        bg={colors.iconBg}
        display="grid"
        placeItems="center"
        flex="none"
        color={colors.icon}
      >
        {icon}
      </Box>
      <Box minW={0}>
        <Text fontSize="14px" fontWeight={650} color="text.primary">
          {title}
        </Text>
        <Text fontSize="12px" color="text.secondary" mt="1px">
          {hint}
        </Text>
      </Box>
      <Button
        {...(href ? { as: NextLink, href } : { onClick })}
        ml="auto"
        flex="none"
        h="40px"
        minH="40px"
        px="14px"
        borderRadius="12px"
        bg={colors.solid}
        color="white"
        fontSize="13px"
        fontWeight={650}
        _hover={{ bg: colors.solid, opacity: 0.9 }}
      >
        {action}
      </Button>
    </Flex>
  )
}

export const ReviewAlertCard = ({
  summary
}: {
  summary: ReviewQueueSummary
}) => {
  const { t } = useTranslation('common')
  const total = summary.pendingTransactions + summary.pendingSalaries
  if (total === 0) return null

  return (
    <AlertCard
      tone="pending"
      icon={<MailIcon boxSize="20px" aria-hidden />}
      title={t('dashboard.home.toReview', { count: total })}
      hint={t('dashboard.home.fromGmail')}
      href="/review"
      action={t('dashboard.home.review')}
    />
  )
}

/** design 21 B: Google invalidated the Gmail token. */
export const GmailLostAlertCard = () => {
  const { t } = useTranslation('common')
  return (
    <AlertCard
      tone="danger"
      icon={<AlertIcon boxSize="20px" aria-hidden />}
      title={t('dashboard.connections.lostTitle')}
      hint={t('dashboard.connections.lostHint')}
      href="/settings/gmail"
      action={t('dashboard.connections.reconnect')}
    />
  )
}

const Card = ({ children }: { children: ReactNode }) => (
  <Box bg="bg.surface" borderRadius="20px" p="16px">
    {children}
  </Box>
)

const CardHeader = ({ title, aside }: { title: string; aside?: ReactNode }) => (
  <Flex justify="space-between" align="baseline" mb="10px">
    <Text as="h2" fontSize="15px" fontWeight="bold" color="text.primary">
      {title}
    </Text>
    {aside}
  </Flex>
)

const SPLIT_ROWS: {
  category: BudgetCategory
  key: keyof PeriodSummary['budget']
  label: string
}[] = [
  { category: 'Necesidad', key: 'necesidad', label: 'needs' },
  { category: 'Deseo', key: 'deseo', label: 'wants' },
  { category: 'Ahorro', key: 'ahorro', label: 'savings' }
]

export const SplitCard = ({
  budget,
  income
}: {
  budget: PeriodSummary['budget']
  income: number
}) => {
  const { t } = useTranslation('common')
  const { locale } = useRouter()
  const split = SPLIT_ROWS.map(({ key }) =>
    income > 0 ? Math.round((budget[key].budgeted / income) * 100) : 0
  )

  return (
    <Card>
      <CardHeader
        title={t('dashboard.split.title')}
        aside={
          <Text fontSize="13px" fontWeight="semibold" color="brand.text">
            {split.join(' · ')}
          </Text>
        }
      />
      {SPLIT_ROWS.map(({ category, key, label }, index) => {
        const { spent, budgeted, remaining } = budget[key]
        const isOver = remaining < 0
        return (
          <Box key={key} mt={index === 0 ? 0 : '12px'}>
            <Flex justify="space-between" fontSize="13px" mb="6px">
              <Flex
                align="center"
                gap="7px"
                fontWeight="semibold"
                color="text.primary"
              >
                <Box
                  w="9px"
                  h="9px"
                  borderRadius="full"
                  bg={`category.${category}`}
                />
                {t(`welcome.split.${label}`)}
              </Flex>
              <Text color="text.secondary" sx={tabular}>
                <Text
                  as="b"
                  fontWeight={650}
                  color={isOver ? 'money.expenseText' : 'text.primary'}
                >
                  {money(spent, locale)}
                </Text>{' '}
                {t('dashboard.split.of')}{' '}
                {money(budgeted, locale).replace(/\.00$/, '')}
              </Text>
            </Flex>
            <Box h="10px" borderRadius="5px" bg="track.bg" overflow="hidden">
              <Box
                h="full"
                borderRadius="5px"
                w={`${
                  budgeted > 0 ? Math.min((spent / budgeted) * 100, 100) : 0
                }%`}
                bg={isOver ? 'money.expense' : `category.${category}`}
              />
            </Box>
          </Box>
        )
      })}
    </Card>
  )
}

const CATEGORY_LABEL: Record<BudgetCategory, string> = {
  Necesidad: 'needs',
  Deseo: 'wants',
  Ahorro: 'savings'
}

export const RecentCard = ({
  transactions
}: {
  transactions: PeriodRecentTransaction[]
}) => {
  const { t } = useTranslation('common')
  const { locale = 'es' } = useRouter()
  const latest = transactions[0]

  return (
    <Card>
      <CardHeader
        title={t('dashboard.home.recent')}
        aside={
          <Link
            as={NextLink}
            href="/movements"
            fontSize="13px"
            fontWeight="semibold"
            color="brand.text"
          >
            {t('dashboard.home.seeAll')}
          </Link>
        }
      />
      {latest ? (
        <Flex align="center" gap="12px" py="10px">
          {(() => {
            const CategoryIcon = movementIcon(
              latest.category,
              latest.description ?? ''
            )
            return (
              <Box
                w="40px"
                h="40px"
                borderRadius="13px"
                bg="brand.subtle"
                color="brand.text"
                display="grid"
                placeItems="center"
                flex="none"
              >
                <CategoryIcon boxSize="20px" />
              </Box>
            )
          })()}
          <Box flex={1} minW={0}>
            <Text
              fontSize="14px"
              fontWeight="semibold"
              color="text.primary"
              noOfLines={1}
            >
              {latest.description || t('review.untitledExpense')}
            </Text>
            <Text fontSize="12px" color="text.secondary" mt="2px">
              {[
                latest.category
                  ? t(`welcome.split.${CATEGORY_LABEL[latest.category]}`)
                  : t('dashboard.home.toClassify'),
                formatRelativeDay(latest.date, locale, {
                  today: t('dashboard.home.today'),
                  yesterday: t('dashboard.home.yesterday')
                })
              ].join(' · ')}
            </Text>
          </Box>
          <Text
            fontSize="14.5px"
            fontWeight={650}
            color="text.primary"
            sx={tabular}
          >
            {money(-Math.abs(latest.amount), locale).replace('-', '−')}
          </Text>
        </Flex>
      ) : (
        <Text fontSize="13px" color="text.secondary" py="10px">
          {t('dashboard.home.noRecent')}
        </Text>
      )}
    </Card>
  )
}

const ConnectionLink = ({
  href,
  icon,
  title,
  status,
  isOk
}: {
  href: string
  icon: ReactNode
  title: string
  status: string
  isOk: boolean
}) => {
  const { t } = useTranslation('common')
  return (
    <Link
      as={NextLink}
      href={href}
      display="flex"
      alignItems="center"
      gap="12px"
      py="10px"
      _hover={{ textDecoration: 'none' }}
    >
      {icon}
      <Box flex={1} minW={0}>
        <Text
          fontSize="14px"
          fontWeight="semibold"
          color="text.primary"
          noOfLines={1}
        >
          {title}
        </Text>
        <Text
          fontSize="12px"
          mt="2px"
          color={isOk ? 'text.secondary' : 'danger.text'}
          fontWeight={isOk ? undefined : 600}
        >
          {status}
        </Text>
      </Box>
      <Box
        role="img"
        aria-label={t(
          isOk ? 'dashboard.connections.ok' : 'dashboard.connections.down'
        )}
        w="10px"
        h="10px"
        borderRadius="full"
        flex="none"
        bg={isOk ? 'conn.ok' : 'conn.err'}
        boxShadow={`0 0 0 4px var(--chakra-colors-conn-${
          isOk ? 'okRing' : 'errRing'
        })`}
      />
      <ChevronRightIcon
        boxSize="18px"
        color="icon.subtle"
        flex="none"
        aria-hidden
      />
    </Link>
  )
}

const connectionIconBox = {
  w: '40px',
  h: '40px',
  borderRadius: '13px',
  display: 'grid',
  placeItems: 'center',
  flex: 'none'
} as const

/**
 * design 21: Gmail and the iPhone Shortcut, each linking to its settings.
 * Relative times use the browser's clock; the rows only exist once SWR has
 * the data in the browser, so the server never renders them.
 */
export const ConnectionsCard = ({ rows }: { rows: ConnectionRow[] }) => {
  const { t } = useTranslation('common')
  const { locale = 'es' } = useRouter()
  if (rows.length === 0) return null

  return (
    <Box bg="bg.surface" borderRadius="20px" p="16px" pb="6px">
      <Text
        as="h2"
        fontSize="15px"
        fontWeight="bold"
        color="text.primary"
        mb="2px"
      >
        {t('dashboard.connections.title')}
      </Text>
      <Stack
        spacing={0}
        divider={<Box borderTopWidth="1px" borderColor="border.subtle" />}
      >
        {rows.map(row =>
          row.kind === 'gmail' ? (
            <ConnectionLink
              key="gmail"
              href="/settings/gmail"
              isOk={row.isOk}
              title={t('dashboard.connections.gmail')}
              status={
                row.isOk
                  ? row.lastSyncAt
                    ? t('dashboard.connections.synced', {
                        when: formatRelativeTime(row.lastSyncAt, locale, {
                          style: 'short'
                        })
                      })
                    : t('dashboard.connections.connected')
                  : row.lastSyncAt
                  ? t('dashboard.connections.disconnectedSince', {
                      when: formatDayAndTime(row.lastSyncAt, locale)
                    })
                  : t('dashboard.connections.disconnected')
              }
              icon={
                <Box
                  {...connectionIconBox}
                  bg={row.isOk ? 'brand.subtle' : 'danger.bg'}
                  color={row.isOk ? 'brand.text' : 'danger.text'}
                >
                  <MailIcon boxSize="20px" aria-hidden />
                </Box>
              }
            />
          ) : (
            <ConnectionLink
              key="shortcut"
              href="/settings/shortcut"
              isOk
              title={t('dashboard.connections.shortcut')}
              status={[
                t('dashboard.connections.lastExpense', {
                  when: formatRelativeTime(row.receivedAt, locale, {
                    style: 'short'
                  })
                }),
                [row.description, money(row.amount, locale)]
                  .filter(Boolean)
                  .join(', ')
              ].join(' · ')}
              icon={
                // The Apple tile is black in both themes, as in the design.
                <Box {...connectionIconBox} bg="black" color="white">
                  <AppleIcon boxSize="18px" aria-hidden />
                </Box>
              }
            />
          )
        )}
      </Stack>
    </Box>
  )
}
