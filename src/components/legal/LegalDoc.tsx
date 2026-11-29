import { AuthScreen, AuthTitle } from '@/components/auth/AuthScreen'
import { Box, Link, Text } from '@chakra-ui/react'
import { useTranslation } from 'next-i18next'
import type { ReactNode } from 'react'

/** Shown on both pages. Keep in step with the backend's LEGAL_VERSION
 * (src/module/auth/legal.constants.ts): changing either text means bumping
 * both, or nobody is asked to accept again. */
export const LEGAL_VERSION = '2026-12-01'

export const LIMITED_USE_URL =
  'https://developers.google.com/terms/api-services-user-data-policy'

/** /privacidad and /terminos (docs/diseno-mobile.html 23 B): the white
 * account screen, the version date under the title, 15 px headings. */
export const LegalDoc = ({
  title,
  children
}: {
  title: string
  children: ReactNode
}) => {
  const { t } = useTranslation('common')
  return (
    <AuthScreen title={title} back={{ href: '/more', label: t('legal.back') }}>
      <Box as="main" mt="4px">
        <AuthTitle>{title}</AuthTitle>
        <Text fontSize="12px" color="text.secondary" mt="4px">
          {t('legal.updated', { version: LEGAL_VERSION })}
        </Text>
        <Box
          mt="4px"
          color="text.primary"
          fontSize="13.5px"
          lineHeight="1.55"
          sx={{
            h2: { fontSize: '15px', fontWeight: 700, mt: '16px', mb: '6px' },
            p: { mb: '8px' },
            'ul, ol': { pl: '18px', mb: '8px' },
            ul: { listStyleType: 'disc' },
            ol: { listStyleType: 'decimal' },
            li: { mb: '6px' },
            a: {
              color: 'brand.text',
              fontWeight: 600,
              textDecoration: 'underline'
            },
            code: { fontSize: '12.5px' }
          }}
        >
          {children}
        </Box>
      </Box>
    </AuthScreen>
  )
}

/** External link in the legal text (new tab). */
export const ExtLink = ({
  href,
  children
}: {
  href: string
  children: ReactNode
}) => (
  <Link
    href={href}
    isExternal
    color="brand.text"
    fontWeight={600}
    textDecoration="underline"
  >
    {children}
  </Link>
)
