import { LegalDoc } from '@/components/legal/LegalDoc'
import { PrivacyContentEn } from '@/components/legal/PrivacyContent.en'
import { PrivacyContentEs } from '@/components/legal/PrivacyContent.es'
import { GetStaticProps } from 'next'
import { useTranslation } from 'next-i18next'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'
import { useRouter } from 'next/router'

/** Public (middleware.ts) and static: the URL Google's OAuth consent
 * screen links to. */
export default function PrivacyPage() {
  const { t } = useTranslation('common')
  const { locale } = useRouter()
  return (
    <LegalDoc title={t('legal.privacyTitle')}>
      {locale === 'en' ? <PrivacyContentEn /> : <PrivacyContentEs />}
    </LegalDoc>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: { ...(await serverSideTranslations(locale as string, ['common'])) }
})
