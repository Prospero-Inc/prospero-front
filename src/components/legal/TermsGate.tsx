import {
  AuthIllustration,
  AuthLead,
  AuthTitle
} from '@/components/auth/AuthScreen'
import { IconBox } from '@/components/design/settings'
import {
  LockIcon,
  MailIcon,
  ShieldIcon,
  TrashIcon
} from '@/components/icons/app'
import { useSettingsRequest } from '@/components/settings/useSettingsRequest'
import { HttpMethod } from '@/enums'
import type { Profile } from '@/interfaces'
import { signOutAndUnsubscribePush } from '@/lib/signOutAndUnsubscribePush'
import { useApi, useRevalidateApi } from '@/lib/useApi'
import { Box, Button, Flex, Stack, Text, useToast } from '@chakra-ui/react'
import { useSession } from 'next-auth/react'
import { useTranslation } from 'next-i18next'
import Head from 'next/head'
import { type ReactNode, useState } from 'react'

import { AcceptTermsCheckbox } from './AcceptTermsCheckbox'

const POINTS = [
  { key: 'data', icon: LockIcon },
  { key: 'gmail', icon: MailIcon },
  { key: 'delete', icon: TrashIcon }
] as const

/** "Antes de seguir" (docs/diseno-mobile.html 23 A): replaces the whole app
 * while the profile says the current legal version wasn't accepted, so
 * there's nothing to close or navigate around. */
const AcceptTermsScreen = () => {
  const { t } = useTranslation('common')
  const { data: session } = useSession()
  const request = useSettingsRequest()
  const revalidateApi = useRevalidateApi()
  const toast = useToast()
  const [accepted, setAccepted] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const onAccept = async () => {
    setIsSaving(true)
    try {
      await request('/proxy/accept-terms', HttpMethod.POST)
      await revalidateApi('auth/profile')
    } catch (error) {
      // Not the settings toast: shell pages don't all load that namespace.
      toast({
        title: t('legal.gate.error'),
        description: error instanceof Error ? error.message : undefined,
        status: 'error',
        isClosable: true
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Box minH="100dvh" bg="bg.surface">
      <Head>
        <title>{t('legal.gate.title')}</title>
      </Head>
      <Box
        as="main"
        maxW="md"
        mx="auto"
        px="20px"
        pt="calc(28px + env(safe-area-inset-top))"
        pb="calc(34px + env(safe-area-inset-bottom))"
      >
        <Box mb="14px" sx={{ '& > div': { mx: 0 } }}>
          <AuthIllustration icon={<ShieldIcon boxSize="34px" />} size="72px" />
        </Box>
        <AuthTitle>{t('legal.gate.title')}</AuthTitle>
        <Box mt="14px" mb="14px">
          <AuthLead>{t('legal.gate.lead')}</AuthLead>
        </Box>
        <Stack as="ul" listStyleType="none" spacing="10px" mb="18px">
          {POINTS.map(({ key, icon: Icon }) => (
            <Flex as="li" key={key} gap="12px" align="flex-start">
              <IconBox
                icon={<Icon boxSize="18px" />}
                bg="brand.subtle"
                color="brand.text"
              />
              <Text fontSize="13.5px" lineHeight="1.45" color="text.primary">
                {t(`legal.gate.points.${key}`)}
              </Text>
            </Flex>
          ))}
        </Stack>
        <AcceptTermsCheckbox
          id="terms-gate-accept"
          isChecked={accepted}
          onChange={setAccepted}
        />
        <Stack spacing="10px" mt="8px">
          <Button
            variant="brand"
            size="cta"
            w="full"
            isDisabled={!accepted}
            isLoading={isSaving}
            onClick={onAccept}
          >
            {t('legal.gate.accept')}
          </Button>
          <Button
            variant="soft"
            size="cta"
            w="full"
            onClick={() =>
              signOutAndUnsubscribePush(session?.accessToken, {
                callbackUrl: '/auth/login'
              })
            }
          >
            {t('more.signOut')}
          </Button>
        </Stack>
      </Box>
    </Box>
  )
}

/** Mounted in AppShell around the whole shell (ADR 0003): the backend
 * decides (`needsTermsAcceptance`), so a version bump asks again with no
 * front change. */
export const TermsGate = ({ children }: { children: ReactNode }) => {
  const { data } = useApi<{ user: Profile }>('auth/profile')
  return data?.user.needsTermsAcceptance ? (
    <AcceptTermsScreen />
  ) : (
    <>{children}</>
  )
}
