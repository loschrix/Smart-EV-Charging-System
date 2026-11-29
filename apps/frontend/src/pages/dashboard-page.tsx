import type { EnergyMix } from '@clearcharge/shared';
import { ArrowRight, BatteryCharging, CalendarDays, Leaf } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/page-header';
import { ErrorState, LoadingState, useErrorMessage } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { DayCards } from '@/features/energy/day-cards';
import { HeatScale } from '@/features/energy/heat-strip';
import { MixBar } from '@/features/energy/mix-bar';
import { isUpcoming } from '@/features/reservations/reservation-status';
import { ReservationItem } from '@/features/reservations/reservation-item';
import { useLocale } from '@/i18n';
import { useBestWindow, useEnergyMix, useReservations } from '@/lib/queries';
import { formatDay, formatRange, formatTime, useNow } from '@/lib/time';

const BEST_WINDOW_HOURS = 3;
const MAX_UPCOMING = 3;

function CurrentMix({ mix }: { mix: EnergyMix }) {
  const { t, formatPercent } = useLocale();
  const { current } = mix;
  return (
    <Card className="flex h-full flex-col">
      <h2 className="text-muted-foreground font-sans text-sm font-medium tracking-normal">
        {t('dashboard.now')}
      </h2>
      {current ? (
        <>
          <p className="my-auto flex flex-wrap py-6 items-baseline gap-x-3">
            <span className="font-display text-primary text-6xl font-bold sm:text-7xl">
              {formatPercent(current.cleanPercentage)}
            </span>
            <span className="text-muted-foreground">
              {t('dashboard.nowHint', {
                range: `${formatTime(current.from)}–${formatTime(current.to)}`,
              })}
            </span>
          </p>
          <MixBar sources={current.sources} />
        </>
      ) : (
        <p className="mt-3">{t('dashboard.noCurrent')}</p>
      )}
    </Card>
  );
}

interface StatProps {
  icon: ReactNode;
  label: string;
  to: string;
  children: ReactNode;
}

function Stat({ icon, label, to, children }: StatProps) {
  return (
    <Link to={to} className="group block rounded-2xl">
      <Card className="group-hover:border-primary flex items-start gap-4 p-4 transition-colors sm:p-5">
        <span className="bg-accent text-accent-foreground grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-muted-foreground text-sm">{label}</p>
          {children}
        </div>
      </Card>
    </Link>
  );
}

function StatValue({ value, hint }: { value: string; hint?: string }) {
  return (
    <>
      <p className="font-display text-lg font-semibold">{value}</p>
      {hint && <p className="text-muted-foreground text-sm">{hint}</p>}
    </>
  );
}

function CleanestDayStat({ mix }: { mix: EnergyMix }) {
  const { t, locale, formatPercent } = useLocale();
  const day = mix.days.find(({ date }) => date === mix.cleanestDate);
  return (
    <Stat icon={<Leaf aria-hidden />} label={t('dashboard.cleanestDay')} to="/energy">
      {day && day.cleanPercentage !== null ? (
        <StatValue
          value={`${t(`days.${day.label}` as const)}, ${formatDay(day.date, locale)}`}
          hint={t('dashboard.cleanestHint', { value: formatPercent(day.cleanPercentage) })}
        />
      ) : (
        <StatValue value={t('dashboard.cleanestUnknown')} />
      )}
    </Stat>
  );
}

function BestWindowStat() {
  const { t, locale, formatPercent } = useLocale();
  const errorMessage = useErrorMessage();
  const { data, error } = useBestWindow(BEST_WINDOW_HOURS);
  return (
    <Stat icon={<BatteryCharging aria-hidden />} label={t('dashboard.bestWindow')} to="/charging">
      {data && (
        <StatValue
          value={formatRange(data.start, data.end, locale)}
          hint={t('dashboard.bestWindowHint', { value: formatPercent(data.cleanPercentage) })}
        />
      )}
      {error && !data && <p className="text-sm">{errorMessage(error)}</p>}
      {!error && !data && <Skeleton className="mt-1 h-10 w-40" />}
    </Stat>
  );
}

function UpcomingStat() {
  const { t, locale } = useLocale();
  const errorMessage = useErrorMessage();
  const now = useNow();
  const { data, error } = useReservations();
  const upcoming = data?.filter((item) => isUpcoming(item, now));
  const next = upcoming?.[0];
  return (
    <Stat icon={<CalendarDays aria-hidden />} label={t('dashboard.upcoming')} to="/reservations">
      {upcoming && (
        <StatValue
          value={String(upcoming.length)}
          hint={
            next
              ? t('dashboard.upcomingNext', {
                  date: formatRange(next.startTime, next.endTime, locale),
                })
              : t('dashboard.upcomingNone')
          }
        />
      )}
      {error && !data && <p className="text-sm">{errorMessage(error)}</p>}
      {!error && !data && <Skeleton className="mt-1 h-10 w-40" />}
    </Stat>
  );
}

function UpcomingReservations() {
  const { t } = useLocale();
  const now = useNow();
  const { data } = useReservations();
  const upcoming = data?.filter((item) => isUpcoming(item, now)).slice(0, MAX_UPCOMING) ?? [];
  if (upcoming.length === 0) return null;
  return (
    <Card>
      <SectionHeader
        title={t('dashboard.upcoming')}
        to="/reservations"
        link={t('dashboard.manage')}
      />
      <ul className="divide-y">
        {upcoming.map((reservation) => (
          <ReservationItem key={reservation.id} reservation={reservation} now={now} />
        ))}
      </ul>
    </Card>
  );
}

function SectionHeader({ title, to, link }: { title: string; to: string; link: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-semibold">{title}</h2>
      <Link
        to={to}
        className="text-primary flex items-center gap-1 text-sm font-medium hover:underline"
      >
        {link}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}

export function DashboardPage() {
  const { t } = useLocale();
  const { data: mix, error, isPending, refetch } = useEnergyMix();

  return (
    <>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        action={
          <Button asChild>
            <Link to="/charging">
              <BatteryCharging aria-hidden />
              {t('dashboard.findWindow')}
            </Link>
          </Button>
        }
      />
      <div className="space-y-8">
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <div>
            {isPending && <LoadingState className="h-64" />}
            {error && !mix && <ErrorState error={error} onRetry={() => void refetch()} />}
            {mix && <CurrentMix mix={mix} />}
          </div>
          <div className="grid content-start gap-4">
            {mix && <CleanestDayStat mix={mix} />}
            <BestWindowStat />
            <UpcomingStat />
          </div>
        </div>
        {mix && (
          <section className="space-y-4">
            <SectionHeader
              title={t('dashboard.threeDays')}
              to="/energy"
              link={t('dashboard.seeMix')}
            />
            <DayCards mix={mix} />
            <HeatScale />
          </section>
        )}
        <UpcomingReservations />
      </div>
    </>
  );
}
