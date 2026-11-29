import { LegalDoc } from '@/components/legal/LegalDoc'
import { TermsContentEn } from '@/components/legal/TermsContent.en'
import { TermsContentEs } from '@/components/legal/TermsContent.es'
import { GetStaticProps } from 'next'
import { useTranslation } from 'next-i18next'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'
import { useRouter } from 'next/router'

/** Public (middleware.ts) and static, like /privacidad. */
export default function TermsPage() {
  const { t } = useTranslation('common')
  const { locale } = useRouter()
  return (
    <LegalDoc title={t('legal.termsTitle')}>
      {locale === 'en' ? <TermsContentEn /> : <TermsContentEs />}
    </LegalDoc>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: { ...(await serverSideTranslations(locale as string, ['common'])) }
})
