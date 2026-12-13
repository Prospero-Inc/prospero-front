import { TermsGate } from '@/components/legal/TermsGate'
import { QuickAddProvider } from '@/components/quick-add'
import { OfflineBanner } from '@/components/states/OfflineBanner'
import { MobileNav } from '@/components/ui/MobileNav'
import { SidebarContent } from '@/components/ui/SidebarContent'
import { Box } from '@chakra-ui/react'
import { useRouter } from 'next/router'
import type { ReactNode } from 'react'

import { useAppShellTitle } from './AppShellTitle'
import { BottomTabBar } from './BottomTabBar'
import { PrefetchTabs } from './PrefetchTabs'

/** Routes rendered inside the app shell (menus, tab bar). */
const APP_SHELL_ROUTES = [
  '/dashboard',
  '/fixed-expenses',
  '/goals',
  '/budget-calculator',
  '/settings',
  '/more',
  '/movements',
  '/review',
  '/reconcile'
]

export const usesAppShell = (pathname: string): boolean =>
  APP_SHELL_ROUTES.some(
    route => pathname === route || pathname.startsWith(`${route}/`)
  )

// Sub-screens: they go back with the top bar's X or "‹ Más" instead.
const NO_TAB_BAR_ROUTES = ['/review', '/reconcile', '/settings/']

const hasTabBarOn = (pathname: string) =>
  !NO_TAB_BAR_ROUTES.some(route =>
    route.endsWith('/') ? pathname.startsWith(route) : pathname === route
  )

/** Height the content leaves free above the phone tab bar. */
const TAB_BAR_SPACE = 'calc(72px + env(safe-area-inset-bottom))'

/**
 * Mounted once in _app for every app route, so navigating swaps only the
 * page: the side menu (desktop), top bar and tab bar (phone) stay put
 * instead of remounting on every screen.
 */
export const AppShell = ({ children }: { children: ReactNode }) => {
  const { pathname } = useRouter()
  const hasTabBar = hasTabBarOn(pathname)
  const { surface } = useAppShellTitle()
  return (
    <TermsGate>
      <QuickAddProvider>
        <PrefetchTabs />
        <Box
          minH="100dvh"
          bg={{ base: surface ? 'bg.surface' : 'bg.canvas', md: 'bg.canvas' }}
        >
          <SidebarContent display={{ base: 'none', md: 'block' }} />
          <Box ml={{ base: 0, md: 60 }}>
            <OfflineBanner />
          </Box>
          <MobileNav />
          <Box
            ml={{ base: 0, md: 60 }}
            p={{ base: 0, md: 4 }}
            pb={{ base: hasTabBar ? TAB_BAR_SPACE : 4, md: 4 }}
          >
            {children}
          </Box>
          {hasTabBar && <BottomTabBar display={{ base: 'flex', md: 'none' }} />}
        </Box>
      </QuickAddProvider>
    </TermsGate>
  )
}
