import type { Reservation } from '@clearcharge/shared';
import { MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { useErrorMessage } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useLocale } from '@/i18n';
import { useCancelReservation } from '@/lib/queries';
import { formatRange } from '@/lib/time';
import { displayStatus } from './reservation-status';

function CancelButton({ reservation }: { reservation: Reservation }) {
  const { t, locale } = useLocale();
  const errorMessage = useErrorMessage();
  const cancelReservation = useCancelReservation();
  const description = {
    station: reservation.station.name,
    date: formatRange(reservation.startTime, reservation.endTime, locale),
  };

  const cancel = () =>
    cancelReservation.mutate(reservation.id, {
      onSuccess: () => toast.success(t('reservations.cancelled')),
      onError: (error) => toast.error(errorMessage(error)),
    });

  return (
    <ConfirmDialog
      trigger={
        <Button
          variant="outline"
          size="sm"
          aria-label={t('reservations.cancelLabel', description)}
          disabled={cancelReservation.isPending}
        >
          {t('reservations.cancel')}
        </Button>
      }
      title={t('reservations.confirmTitle')}
      description={t('reservations.confirmText', description)}
      confirmLabel={t('reservations.confirmYes')}
      dismissLabel={t('reservations.confirmNo')}
      onConfirm={cancel}
    />
  );
}

export function ReservationItem({ reservation, now }: { reservation: Reservation; now: Date }) {
  const { t, locale } = useLocale();
  const status = displayStatus(reservation, now);
  const { station, startTime, endTime, durationHours } = reservation;

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {station.name}
          <Badge tone={status === 'ACTIVE' ? 'success' : 'neutral'}>
            {t(`reservations.status${status}` as const)}
          </Badge>
        </p>
        <p className="mt-1 text-sm">
          {formatRange(startTime, endTime, locale)} ({t('common.hours', { count: durationHours })})
        </p>
        <p className="text-muted-foreground mt-1 flex items-center gap-1 text-sm">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          {station.location}
        </p>
      </div>
      {status === 'ACTIVE' && <CancelButton reservation={reservation} />}
    </li>
  );
}
