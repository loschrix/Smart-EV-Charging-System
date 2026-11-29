import { durationHoursSchema } from '@clearcharge/shared';
import { z } from 'zod';
import { londonInputsToIso } from '@/lib/time';

/** Messages are translation keys, so the schema does not depend on the language. */
export const reservationFormSchema = z
  .object({
    stationId: z.uuid('stationRequired'),
    date: z.iso.date('dateRequired'),
    time: z.string().regex(/^\d{2}:\d{2}$/, 'timeRequired'),
    durationHours: durationHoursSchema,
  })
  .transform(({ stationId, date, time, durationHours }, context) => {
    const startTime = londonInputsToIso(date, time);
    if (startTime === null || Date.parse(startTime) < Date.now()) {
      context.addIssue({
        code: 'custom',
        path: ['time'],
        message: startTime === null ? 'nonexistent' : 'inPast',
      });
      return z.NEVER;
    }
    return { stationId, startTime, durationHours };
  });

export type ReservationFormInput = z.input<typeof reservationFormSchema>;
export type ReservationFormOutput = z.output<typeof reservationFormSchema>;

export type ReservationFormError =
  'stationRequired' | 'dateRequired' | 'timeRequired' | 'nonexistent' | 'inPast';
