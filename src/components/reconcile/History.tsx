import { formatMoney } from '@/lib/formatMoney'
import type { BolsaKey, CheckpointView } from '@/services/reconciliation'
import { Box, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'next-i18next'
import { useRouter } from 'next/router'

import { differenceTone, toCents } from './diff'
import {
  BolsaIcon,
  formatCheckpointDayAndTime,
  signedMoney,
  tabular
} from './pieces'

const KEY_OF: Record<CheckpointView['category'], BolsaKey> = {
  Necesidad: 'necesidad',
  Deseo: 'deseo'
}

const TONE_COLOR = {
  ok: 'reconcile.okText',
  less: 'danger.text',
  more: 'text.secondary'
} as const

/** Historial (docs/diseno-mobile.html 22c · E): the last reconciles of both
 * bolsas; tapping one offers to delete it. */
export const History = ({
  history,
  onDelete
}: {
  history: CheckpointView[]
  onDelete: (_checkpoint: CheckpointView) => void
}) => {
  const { t } = useTranslation('reconcile')
  const { locale } = useRouter()

  return (
    <Box
      as="section"
      aria-label={t('history.title')}
      bg="bg.surface"
      borderRadius="20px"
      p="16px"
      pb="6px"
    >
      <Text
        as="h2"
        fontSize="15px"
        fontWeight="bold"
        color="text.primary"
        mb="2px"
      >
        {t('history.title')}
      </Text>
      <Box
        as="ul"
        listStyleType="none"
        sx={{
          '& > li + li': {
            borderTop: '1px solid',
            borderColor: 'border.subtle'
          }
        }}
      >
        {history.map(checkpoint => {
          const name = t(`bolsa.${KEY_OF[checkpoint.category]}.name`)
          const date = formatCheckpointDayAndTime(
            checkpoint.countedThrough,
            locale
          )
          const cents =
            checkpoint.difference === null
              ? null
              : toCents(checkpoint.difference)
          const tone = cents === null ? null : differenceTone(cents)
          return (
            <li key={checkpoint.id}>
              <Flex
                as="button"
                type="button"
                onClick={() => onDelete(checkpoint)}
                aria-label={t('history.deleteLabel', { name, date })}
                w="full"
                align="center"
                gap="12px"
                py="10px"
                textAlign="left"
              >
                <BolsaIcon category={checkpoint.category} small />
                <Box flex={1} minW={0}>
                  <Text
                    fontSize="14px"
                    fontWeight="semibold"
                    color="text.primary"
                    noOfLines={1}
                  >
                    {name}
                  </Text>
                  <Text fontSize="12px" color="text.secondary" mt="2px">
                    {date}
                  </Text>
                </Box>
                <Box textAlign="right">
                  <Text
                    fontSize="14.5px"
                    fontWeight={650}
                    color="text.primary"
                    sx={tabular}
                  >
                    {formatMoney(checkpoint.balance, locale)}
                  </Text>
                  <Text
                    fontSize="11.5px"
                    fontWeight={650}
                    mt="2px"
                    color={tone ? TONE_COLOR[tone] : 'text.secondary'}
                    sx={tabular}
                  >
                    {cents === null || tone === null
                      ? t('history.start')
                      : tone === 'ok'
                      ? t('history.ok')
                      : t(`history.${tone}`, {
                          amount: signedMoney(cents, locale)
                        })}
                  </Text>
                </Box>
              </Flex>
            </li>
          )
        })}
      </Box>
    </Box>
  )
}
