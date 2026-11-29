import { durationHoursSchema } from '@clearcharge/shared';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/page-header';
import { ErrorState, LoadingState } from '@/components/states';
import { Card, CardTitle } from '@/components/ui/card';
import { ReservationCalendar } from '@/features/reservations/reservation-calendar';
import { ReservationForm } from '@/features/reservations/reservation-form';
import { ReservationList } from '@/features/reservations/reservation-list';
import { useLocale } from '@/i18n';
import { useStations } from '@/lib/queries';

/** The link from the best window carries its start and duration; anything invalid is ignored. */
function readPrefill(params: URLSearchParams) {
  const start = params.get('start');
  const duration = durationHoursSchema.safeParse(Number(params.get('duration')));
  return {
    start: start !== null && !Number.isNaN(Date.parse(start)) ? start : null,
    duration: duration.success ? duration.data : 1,
  };
}

export default function ReservationsPage() {
  const { t } = useLocale();
  const { data: stations, error, isPending, refetch } = useStations();
  const [params, setParams] = useSearchParams();
  const [createdCount, setCreatedCount] = useState(0);
  const prefill = readPrefill(params);

  const resetForm = () => {
    setParams({}, { replace: true });
    setCreatedCount((count) => count + 1);
  };

  return (
    <>
      <PageHeader title={t('reservations.title')} subtitle={t('reservations.subtitle')} />
      {isPending && <LoadingState className="h-96" />}
      {error && !stations && <ErrorState error={error} onRetry={() => void refetch()} />}
      {stations && (
        <div className="space-y-6">
          <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
            <Card>
              <CardTitle className="mb-4">{t('reservations.new')}</CardTitle>
              <ReservationForm
                key={`${params.toString()}-${createdCount}`}
                stations={stations}
                initialStart={prefill.start}
                initialDuration={prefill.duration}
                onCreated={resetForm}
              />
            </Card>
            <ReservationList />
          </div>
          <ReservationCalendar stations={stations} />
        </div>
      )}
    </>
  );
}
