import { connectionRows } from '@/components/dashboard/connections'
import { FirstSteps, NoMovementsCard } from '@/components/dashboard/FirstSteps'
import {
  ConnectionsCard,
  GmailLostAlertCard,
  HomeHero,
  RecentCard,
  ReviewAlertCard,
  SplitCard
} from '@/components/dashboard/HomeCards'
import { ProsperoLayout } from '@/components/layouts'
import { LoadError } from '@/components/states/LoadError'
import { getPageSkeleton } from '@/components/ui/PageSkeletons'
import { Profile } from '@/interfaces'
import { needsGmailReconnect } from '@/lib/gmailConnection'
import { useApi } from '@/lib/useApi'
import type { GmailConnectionStatus } from '@/services/gmail'
import { PeriodSummary } from '@/services/periods'
import { ReviewQueueSummary } from '@/services/reviewQueue'
import type { ShortcutStatus } from '@/services/shortcuts'
import { Stack } from '@chakra-ui/react'
import { GetStaticProps } from 'next'
import { useSession } from 'next-auth/react'
import { useTranslation } from 'next-i18next'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'
import { useRouter } from 'next/router'

/**
 * Inicio (docs/diseno-mobile.html, 01): what's left to spend this period
 * first, then pending Gmail movements, the split as bars and the latest
 * movement.
 */
const Dashboard = () => {
  const { t } = useTranslation('common')
  const router = useRouter()
  const { data: session } = useSession()
  // Client-side data (SWR), each part independent: if the review queue
  // fails, the rest of the dashboard still shows.
  const periodQuery = useApi<PeriodSummary>('periods/current')
  const reviewQueueQuery = useApi<ReviewQueueSummary>('review-queue/summary')
  const { data: profileData } = useApi<{ user: Profile }>('auth/profile')
  const gmailQuery = useApi<GmailConnectionStatus>('gmail/connection')
  const shortcutQuery = useApi<ShortcutStatus>('shortcuts/status')
  const period = periodQuery.data ?? null
  const reviewQueue = reviewQueueQuery.data ?? null
  // A failed source just drops its row/alert: no LoadError on Inicio for it.
  const gmail = gmailQuery.error ? undefined : gmailQuery.data
  const shortcut = shortcutQuery.error ? undefined : shortcutQuery.data
  const gmailLost = needsGmailReconnect(gmail) && <GmailLostAlertCard />

  const firstName =
    profileData?.user.firstName || session?.user?.name?.split(' ')[0] || ''
  const greeting = firstName
    ? t('dashboard.home.greeting', { name: firstName })
    : undefined

  const layout = (children: React.ReactNode) => (
    <ProsperoLayout
      title={t('dashboard.pageTitle')}
      pageDescription={t('dashboard.pageDescription')}
      greeting={greeting}
    >
      {children}
    </ProsperoLayout>
  )

  // First load: the dashboard's skeleton, not the empty state.
  const PageSkeleton = getPageSkeleton(router.pathname)
  if (periodQuery.data === undefined && !periodQuery.error && PageSkeleton)
    return layout(<PageSkeleton />)

  if (!period)
    return layout(
      <Stack className="stagger" spacing="12px" maxW="lg" pb={4}>
        <LoadError
          what={t('states.what.period')}
          onRetry={() => periodQuery.mutate()}
          isRetrying={periodQuery.isValidating}
        />
      </Stack>
    )

  // First use: no income this period yet (design 13, "Inicio vacío"). No
  // "Conexiones" card here: the first steps already have the Gmail step.
  if (period.income === 0)
    return layout(
      <Stack className="stagger" spacing="12px" maxW="lg" pb={4}>
        <FirstSteps />
        {gmailLost}
        {reviewQueue && <ReviewAlertCard summary={reviewQueue} />}
        {period.recentTransactions.length > 0 ? (
          <RecentCard transactions={period.recentTransactions} />
        ) : (
          <NoMovementsCard />
        )}
      </Stack>
    )

  return layout(
    <Stack className="stagger" spacing="12px" maxW="lg" pb={4}>
      <HomeHero period={period} />
      {gmailLost}
      {reviewQueue && <ReviewAlertCard summary={reviewQueue} />}
      <SplitCard budget={period.budget} income={period.income} />
      <RecentCard transactions={period.recentTransactions} />
      <ConnectionsCard rows={connectionRows(gmail, shortcut)} />
    </Stack>
  )
}

// Translations only: the data is loaded client-side (see useApi above) and
// the middleware already guards the route.
export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale as string, [
      'common',
      'sidebar',
      'mobileNav'
    ]))
  }
})

export default Dashboard
