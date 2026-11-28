import { AlertCard } from '@/components/dashboard/HomeCards'
import { CheckIcon, AlertIcon, MailIcon } from '@/components/icons/app'
import { useOpenQuickAdd } from '@/components/quick-add'
import { BolsaCard } from '@/components/reconcile/BolsaCard'
import {
  areOpposite,
  differenceCents,
  parseBalance
} from '@/components/reconcile/diff'
import { History } from '@/components/reconcile/History'
import { signedMoney, tabular, Warn } from '@/components/reconcile/pieces'
import { SettingsLayout } from '@/components/settings/SettingsLayout'
import { LoadError } from '@/components/states/LoadError'
import { useConfirm } from '@/components/ui/ConfirmSheet'
import { HttpMethod } from '@/enums'
import { useIsOnline } from '@/hooks/useIsOnline'
import { formatMoney } from '@/lib/formatMoney'
import { localApiService } from '@/lib/localApiService'
import { useApi, useUpdateApiCache } from '@/lib/useApi'
import type {
  BolsaKey,
  CheckpointView,
  CreateCheckpointsData,
  ReconciliationHint,
  ReconciliationView
} from '@/services/reconciliation'
import { Box, Button, Flex, Stack, Text, useToast } from '@chakra-ui/react'
import { GetStaticProps } from 'next'
import { useSession } from 'next-auth/react'
import { useTranslation } from 'next-i18next'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'
import { useRouter } from 'next/router'
import { useState } from 'react'

const BOLSAS: BolsaKey[] = ['necesidad', 'deseo']
const EMPTY_INPUTS: Record<BolsaKey, string> = { necesidad: '', deseo: '' }

const GLOBAL_KINDS = new Set<ReconciliationHint['kind']>([
  'gmailDisconnected',
  'pendingReview',
  'unconvertedBankEmails',
  'possibleDuplicatesUnresolved'
])

/**
 * Cuadrar con el banco (docs/diseno-mobile.html 22–22c,
 * docs/architecture/cuadrar-con-banco.md): each account's available balance
 * against its bolsa (BAC = Necesidad, Agrícola = Deseo). Saving makes the
 * real balance the new starting point; it never creates a movement.
 */
export default function ReconcilePage() {
  const { t } = useTranslation('reconcile')
  const { locale } = useRouter()
  const toast = useToast()
  const confirm = useConfirm()
  const openQuickAdd = useOpenQuickAdd()
  const isOnline = useIsOnline()
  const updateApiCache = useUpdateApiCache()
  const { data: session } = useSession()
  const { data, error, mutate, isValidating } =
    useApi<ReconciliationView>('reconciliation')
  const [inputs, setInputs] = useState(EMPTY_INPUTS)
  const [isSaving, setIsSaving] = useState(false)

  const authorization = { Authorization: `Bearer ${session?.accessToken}` }
  const money = (amount: number) => formatMoney(amount, locale)

  const typed = {
    necesidad: parseBalance(inputs.necesidad),
    deseo: parseBalance(inputs.deseo)
  }
  const isInvalid = (key: BolsaKey) =>
    inputs[key].trim() !== '' && typed[key] === null
  const differences = {
    necesidad: differenceCents(
      data?.bolsas.necesidad.sinceBase?.expectedBalance ?? null,
      typed.necesidad
    ),
    deseo: differenceCents(
      data?.bolsas.deseo.sinceBase?.expectedBalance ?? null,
      typed.deseo
    )
  }
  const isOpposite = areOpposite(differences.necesidad, differences.deseo)

  const toSave = BOLSAS.filter(key => typed[key] !== null)
  const hasAnyBase = BOLSAS.some(key => data?.bolsas[key].base)
  const isAdjusting = toSave.length
    ? toSave.some(key => data?.bolsas[key].base)
    : hasAnyBase
  const canSave =
    toSave.length > 0 &&
    !BOLSAS.some(isInvalid) &&
    !isSaving &&
    !!data &&
    isOnline
  const gmailHint = data?.hints.find(hint => hint.kind === 'gmailDisconnected')

  const showError = (cause: unknown) =>
    toast({
      title: t('toast.error'),
      description: cause instanceof Error ? cause.message : undefined,
      status: 'error',
      isClosable: true
    })

  const save = async () => {
    if (!canSave || !data) return
    if (
      isAdjusting &&
      !(await confirm({
        title: t('confirm.title'),
        description: t('confirm.description'),
        confirmLabel: t('save.adjust'),
        hero: (
          <Flex
            boxSize="64px"
            borderRadius="20px"
            bg="brand.subtle"
            color="brand.text"
            align="center"
            justify="center"
            aria-hidden
          >
            <CheckIcon boxSize="30px" />
          </Flex>
        ),
        details: (
          <Stack spacing="10px" mt="14px">
            <Box layerStyle="card" bg="miniSteps.bg">
              {toSave.map((key, index) => {
                const difference = differences[key]
                return (
                  <Flex
                    key={key}
                    align="center"
                    minH="56px"
                    gap="12px"
                    fontSize="15px"
                    borderTopWidth={index ? '1px' : 0}
                    borderColor="border.subtle"
                  >
                    <Text as="span" textStyle="rowLabel" w="84px" flex="none">
                      {t(`bolsa.${key}.account`)}
                    </Text>
                    <Text
                      as="span"
                      fontWeight="semibold"
                      color="text.primary"
                      sx={tabular}
                    >
                      {money(typed[key] ?? 0)}
                    </Text>
                    <Text
                      as="span"
                      ml="auto"
                      fontSize="12px"
                      color="text.secondary"
                      sx={tabular}
                    >
                      {difference === null
                        ? t('confirm.startingPoint')
                        : t('confirm.difference', {
                            amount: signedMoney(difference, locale)
                          })}
                    </Text>
                  </Flex>
                )
              })}
            </Box>
            {gmailHint && typed.necesidad !== null && (
              <Warn>{t('confirm.gmailWarn')}</Warn>
            )}
          </Stack>
        )
      }))
    )
      return

    const body: CreateCheckpointsData = Object.fromEntries(
      toSave.map(key => [key, typed[key]])
    )
    setIsSaving(true)
    try {
      await localApiService.request<CheckpointView[]>({
        endPoint: '/proxy/create-balance-checkpoints',
        method: HttpMethod.POST,
        data: body,
        headers: { ...authorization, 'x-lang': locale ?? 'es' }
      })
      setInputs(EMPTY_INPUTS)
      toast({ title: t('toast.saved'), status: 'success', isClosable: true })
      await mutate()
    } catch (cause) {
      showError(cause)
    } finally {
      setIsSaving(false)
    }
  }

  const deleteCheckpoint = async (checkpoint: CheckpointView) => {
    if (
      !(await confirm({
        title: t('history.confirmTitle'),
        description: t('history.confirmDescription'),
        confirmLabel: t('history.confirmLabel'),
        destructive: true
      }))
    )
      return

    // Gone at once; the refresh restores it if the delete fails.
    updateApiCache<ReconciliationView>('reconciliation', view => ({
      ...view,
      history: view.history.filter(row => row.id !== checkpoint.id)
    }))
    try {
      await localApiService.request({
        endPoint: `/proxy/delete-balance-checkpoint?id=${checkpoint.id}`,
        method: HttpMethod.DELETE,
        headers: { ...authorization, 'x-lang': locale ?? 'es' }
      })
      toast({ title: t('toast.deleted'), status: 'success', isClosable: true })
    } catch (cause) {
      showError(cause)
    }
    // The base of that bolsa may have changed either way.
    await mutate()
  }

  const globalAlert = (hint: ReconciliationHint) => {
    switch (hint.kind) {
      case 'gmailDisconnected':
        return (
          <AlertCard
            key={hint.kind}
            tone="danger"
            icon={<AlertIcon boxSize="20px" aria-hidden />}
            title={t('alert.gmailTitle')}
            hint={t('alert.gmailHint')}
            href="/settings/gmail"
            action={t('alert.gmailAction')}
          />
        )
      case 'pendingReview':
        return (
          <AlertCard
            key={hint.kind}
            tone="pending"
            icon={<MailIcon boxSize="20px" aria-hidden />}
            title={t('alert.pendingTitle', { count: hint.count })}
            hint={t('alert.pendingHint')}
            href="/review"
            action={t('alert.pendingAction')}
          />
        )
      case 'unconvertedBankEmails':
        return (
          <AlertCard
            key={hint.kind}
            tone="pending"
            icon={<MailIcon boxSize="20px" aria-hidden />}
            title={t('alert.unconvertedTitle', { count: hint.count })}
            hint={t('alert.unconvertedHint')}
            onClick={() => openQuickAdd({ kind: 'expense' })}
            action={t('alert.unconvertedAction')}
          />
        )
      case 'possibleDuplicatesUnresolved':
        return (
          <AlertCard
            key={hint.kind}
            tone="pending"
            icon={<MailIcon boxSize="20px" aria-hidden />}
            title={t('alert.duplicatesTitle', { count: hint.count })}
            hint={t('alert.duplicatesHint')}
            href="/movements"
            action={t('alert.duplicatesAction')}
          />
        )
      default:
        return null
    }
  }

  return (
    <SettingsLayout title={t('title')} isLoading={data === undefined && !error}>
      {error && !data ? (
        <LoadError
          what={t('loadWhat')}
          onRetry={() => mutate()}
          isRetrying={isValidating}
        />
      ) : data ? (
        <Stack spacing="10px">
          {data.hints
            .filter(hint => GLOBAL_KINDS.has(hint.kind))
            .map(globalAlert)}
          {isOpposite && <Warn>{t('wrongBag')}</Warn>}
          <Text
            fontSize="13.5px"
            color="text.secondary"
            lineHeight="1.5"
            mx="2px"
          >
            {t('lede')}
          </Text>
          {BOLSAS.map(key => (
            <BolsaCard
              key={key}
              bolsaKey={key}
              bolsa={data.bolsas[key]}
              hints={data.hints.flatMap(hint =>
                (hint.kind === 'unpaidFixedExpenses' ||
                  hint.kind === 'extraIncome' ||
                  hint.kind === 'sameDayAfterBase') &&
                hint.category === data.bolsas[key].category
                  ? [hint]
                  : []
              )}
              value={inputs[key]}
              onChange={value => setInputs(prev => ({ ...prev, [key]: value }))}
              isInvalid={isInvalid(key)}
              difference={differences[key]}
              isOpposite={isOpposite}
              onRegisterExpense={amount =>
                openQuickAdd({
                  kind: 'expense',
                  amount,
                  category: data.bolsas[key].category
                })
              }
            />
          ))}
          {!hasAnyBase && (
            <Text textStyle="help" mx="2px">
              {t('onlyOne')}
            </Text>
          )}
          {data.history.length > 0 && (
            <History history={data.history} onDelete={deleteCheckpoint} />
          )}

          {/* .bz-bar: fixed at thumb height on phones. */}
          <Box h={{ base: '84px', md: 0 }} aria-hidden />
          <Box
            position={{ base: 'fixed', md: 'static' }}
            left={0}
            right={0}
            bottom={0}
            zIndex="docked"
            pt="10px"
            px={{ base: '16px', md: 0 }}
            pb={{ base: 'max(28px, env(safe-area-inset-bottom))', md: 0 }}
            bg={{ base: 'bg.surface', md: 'transparent' }}
            borderTopWidth={{ base: '1px', md: 0 }}
            borderColor="border.subtle"
          >
            <Button
              variant="brand"
              size="cta"
              h="50px"
              w="full"
              isDisabled={!canSave}
              isLoading={isSaving}
              onClick={save}
            >
              {isAdjusting ? t('save.adjust') : t('save.first')}
            </Button>
          </Box>
        </Stack>
      ) : null}
    </SettingsLayout>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale as string, [
      'common',
      'sidebar',
      'mobileNav',
      'reconcile'
    ]))
  }
})
