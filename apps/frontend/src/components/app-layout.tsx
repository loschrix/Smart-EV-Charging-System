import {
  BatteryCharging,
  CalendarDays,
  Languages,
  LayoutDashboard,
  Moon,
  Sun,
  Wind,
  Zap,
} from 'lucide-react';
import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router';
import { Toaster } from 'sonner';
import { useLocale } from '@/i18n';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { LoadingState } from './states';
import { Button } from './ui/button';

const LINKS = [
  { to: '/', key: 'dashboard', icon: LayoutDashboard },
  { to: '/energy', key: 'energy', icon: Wind },
  { to: '/charging', key: 'charging', icon: BatteryCharging },
  { to: '/reservations', key: 'reservations', icon: CalendarDays },
] as const;

function Navigation() {
  const { t } = useLocale();
  return (
    <nav
      aria-label={t('nav.label')}
      className="bg-card fixed inset-x-0 bottom-0 z-40 flex border-t pb-[env(safe-area-inset-bottom)] md:static md:gap-1 md:border-0 md:bg-transparent md:pb-0"
    >
      {LINKS.map(({ to, key, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            cn(
              'flex flex-1 flex-col items-center gap-1 px-1 py-2 text-xs font-medium transition-colors md:flex-none md:flex-row md:gap-2 md:rounded-lg md:px-3 md:text-sm',
              isActive
                ? 'text-primary md:bg-accent md:text-accent-foreground'
                : 'text-muted-foreground hover:text-foreground md:hover:bg-muted',
            )
          }
        >
          <Icon className="size-5 md:size-4" aria-hidden />
          {t(`nav.${key}` as const)}
        </NavLink>
      ))}
    </nav>
  );
}

// The header must not blur on phones: a backdrop filter would capture the fixed bottom bar.
export function AppLayout() {
  const { t, locale, toggleLanguage } = useLocale();
  const { isDark, toggle } = useTheme();

  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <a
        href="#content"
        className="bg-card sr-only z-50 rounded-lg p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('nav.skip')}
      </a>
      <header className="bg-background md:bg-background/90 sticky top-0 z-30 border-b md:backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <NavLink to="/" className="font-display flex items-center gap-2 text-lg font-bold">
            <span className="bg-primary text-primary-foreground grid size-8 place-items-center rounded-lg">
              <Zap className="size-4" aria-hidden />
            </span>
            ClearCharge
          </NavLink>
          <Navigation />
          <div className="flex">
            <Button
              variant="ghost"
              onClick={toggleLanguage}
              aria-label={t('common.switchLanguage')}
            >
              <Languages aria-hidden />
              {locale.toUpperCase()}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggle}
              aria-label={t(isDark ? 'common.switchToLight' : 'common.switchToDark')}
            >
              {isDark ? <Sun aria-hidden /> : <Moon aria-hidden />}
            </Button>
          </div>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-8 outline-none sm:px-6">
        <Suspense fallback={<LoadingState className="h-96" />}>
          <Outlet />
        </Suspense>
      </main>
      {/* Below the header, so a message never covers the language and theme switches. */}
      <Toaster
        theme={isDark ? 'dark' : 'light'}
        position="top-right"
        offset={{ top: 76 }}
        mobileOffset={{ top: 76 }}
        richColors
        closeButton
      />
    </div>
  );
}
