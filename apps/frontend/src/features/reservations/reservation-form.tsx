import { zodResolver } from '@hookform/resolvers/zod';
import { type ChargingStation, DURATION_OPTIONS } from '@clearcharge/shared';
import { useState } from 'react';
import { type FieldError, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { useErrorMessage } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Field, Input, NativeSelect } from '@/components/ui/field';
import { useLocale } from '@/i18n';
import { useCreateReservation } from '@/lib/queries';
import {
  addHours,
  formatDayTime,
  londonInputsToIso,
  nextHalfHour,
  toLondonInputs,
} from '@/lib/time';
import {
  type ReservationFormError,
  type ReservationFormInput,
  type ReservationFormOutput,
  reservationFormSchema,
} from './reservation-form-schema';

const HALF_HOURS = Array.from(
  { length: 48 },
  (_, index) => `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`,
);

interface ReservationFormProps {
  stations: ChargingStation[];
  initialStart: string | null;
  initialDuration: number;
  onCreated: () => void;
}

export function ReservationForm(props: ReservationFormProps) {
  const { stations, initialStart, initialDuration, onCreated } = props;
  const { t, locale } = useLocale();
  const errorMessage = useErrorMessage();
  const createReservation = useCreateReservation();
  const [defaultValues] = useState(() => ({
    stationId: '',
    ...toLondonInputs(initialStart ?? nextHalfHour(new Date())),
    durationHours: initialDuration,
  }));

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ReservationFormInput, unknown, ReservationFormOutput>({
    resolver: zodResolver(reservationFormSchema),
    defaultValues,
  });

  const [stationId, date, time, durationHours] = useWatch({
    control,
    name: ['stationId', 'date', 'time', 'durationHours'],
  });
  const station = stations.find(({ id }) => id === stationId);
  const start = date && time ? londonInputsToIso(date, time) : null;

  const messageOf = (error: FieldError | undefined) =>
    error?.message && t(`reservations.${error.message as ReservationFormError}` as const);

  const submit = handleSubmit((values) =>
    createReservation.mutate(values, {
      onSuccess: (reservation) => {
        toast.success(t('reservations.created', { station: reservation.station.name }));
        onCreated();
      },
      onError: (error) => toast.error(errorMessage(error)),
    }),
  );

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
      <Field id="station" label={t('reservations.station')} error={messageOf(errors.stationId)}>
        {(field) => (
          <NativeSelect {...field} {...register('stationId')}>
            <option value="">{t('reservations.chooseStation')}</option>
            {stations.map(({ id, code, name }) => (
              <option key={id} value={id}>
                {code} · {name}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      {station && (
        <p className="text-muted-foreground -mt-2 text-sm">
          {t('reservations.stationDetails', {
            location: station.location,
            power: station.powerKw,
            connector: station.connectorType,
          })}
          {station.description && <span className="block">{station.description}</span>}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="date" label={t('reservations.date')} error={messageOf(errors.date)}>
          {(field) => <Input type="date" {...field} {...register('date')} />}
        </Field>
        <Field id="time" label={t('reservations.time')} error={messageOf(errors.time)}>
          {(field) => (
            <NativeSelect {...field} {...register('time')}>
              {HALF_HOURS.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>

      <Field
        id="durationHours"
        label={t('reservations.duration')}
        error={errors.durationHours && t('reservations.durationInvalid')}
      >
        {(field) => (
          <NativeSelect {...field} {...register('durationHours', { valueAsNumber: true })}>
            {DURATION_OPTIONS.map((hours) => (
              <option key={hours} value={hours}>
                {t('common.hours', { count: hours })}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>

      {start && (
        <p className="text-muted-foreground text-sm">
          {t('reservations.endsAt', {
            date: formatDayTime(addHours(start, durationHours), locale),
          })}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={createReservation.isPending}>
        {t(createReservation.isPending ? 'reservations.submitting' : 'reservations.submit')}
      </Button>
    </form>
  );
}
