import type { Reservation } from '@clearcharge/shared';
import { CalendarX, Download } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { useLocale } from '@/i18n';
import { useReservations } from '@/lib/queries';
import { useNow } from '@/lib/time';
import { downloadFile, toCsv, toIcs } from './export';
import { ReservationItem } from './reservation-item';
import { isUpcoming } from './reservation-status';

function ExportButtons({ all, upcoming }: { all: Reservation[]; upcoming: Reservation[] }) {
  const { t } = useLocale();
  const now = useNow();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={all.length === 0}
        onClick={() => downloadFile('reservations.csv', 'text/csv', toCsv(all, now, t))}
      >
        <Download aria-hidden />
        {t('reservations.exportCsv')}
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={upcoming.length === 0}
        onClick={() => downloadFile('reservations.ics', 'text/calendar', toIcs(upcoming, now))}
      >
        <Download aria-hidden />
        {t('reservations.exportIcs')}
      </Button>
    </div>
  );
}

export function ReservationList() {
  const { t } = useLocale();
  const now = useNow();
  const { data: reservations, error, isPending, refetch } = useReservations();

  const upcoming = reservations?.filter((item) => isUpcoming(item, now)) ?? [];
  const history = reservations?.filter((item) => !isUpcoming(item, now)).reverse() ?? [];

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>{t('reservations.list')}</CardTitle>
          <CardDescription>{t('reservations.identity')}</CardDescription>
        </div>
        {reservations && <ExportButtons all={reservations} upcoming={upcoming} />}
      </div>

      <div className="mt-4">
        {isPending && <LoadingState />}
        {error && !reservations && <ErrorState error={error} onRetry={() => void refetch()} />}
        {reservations && upcoming.length === 0 && (
          <EmptyState icon={<CalendarX aria-hidden />} title={t('reservations.empty')}>
            {t('reservations.emptyHint')}
          </EmptyState>
        )}
        {upcoming.length > 0 && (
          <section aria-label={t('reservations.upcoming')}>
            <ul className="divide-y">
              {upcoming.map((reservation) => (
                <ReservationItem key={reservation.id} reservation={reservation} now={now} />
              ))}
            </ul>
          </section>
        )}
        {history.length > 0 && (
          <details className="mt-4 border-t pt-4">
            <summary className="cursor-pointer text-sm font-medium">
              {t('reservations.history')} ({history.length})
            </summary>
            <ul className="divide-y">
              {history.map((reservation) => (
                <ReservationItem key={reservation.id} reservation={reservation} now={now} />
              ))}
            </ul>
          </details>
        )}
      </div>
    </Card>
  );
}
