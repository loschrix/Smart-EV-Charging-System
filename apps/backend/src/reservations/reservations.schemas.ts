import { z } from 'zod';

const MAX_RANGE_DAYS = 62;

const timestamp = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

export const occupancyQuerySchema = z
  .object({ from: timestamp, to: timestamp })
  .refine(({ from, to }) => from < to, '"from" must be before "to"')
  .refine(
    ({ from, to }) => to.getTime() - from.getTime() <= MAX_RANGE_DAYS * 86_400_000,
    `The range cannot exceed ${MAX_RANGE_DAYS} days`,
  );
export type OccupancyQuery = z.output<typeof occupancyQuerySchema>;

export const reservationIdSchema = z.uuid();
