import { z } from 'zod';

export const MIN_DURATION_HOURS = 1;
export const MAX_DURATION_HOURS = 6;
export const DURATION_OPTIONS = [1, 2, 3, 4, 5, 6] as const;

/** Identifies an anonymous browser. It is not authentication, see README. */
export const USER_ID_HEADER = 'x-user-id';

export const durationHoursSchema = z.number().int().min(MIN_DURATION_HOURS).max(MAX_DURATION_HOURS);

export const createReservationSchema = z.object({
  stationId: z.uuid(),
  startTime: z.iso.datetime({ offset: true }),
  durationHours: durationHoursSchema,
});
export type CreateReservation = z.infer<typeof createReservationSchema>;

export interface ChargingStation {
  id: string;
  code: string;
  name: string;
  location: string;
  description: string | null;
  powerKw: number;
  connectorType: string;
}

export type ReservationStatus = 'ACTIVE' | 'CANCELLED';

export interface Reservation {
  id: string;
  station: Pick<ChargingStation, 'id' | 'code' | 'name' | 'location'>;
  startTime: string;
  endTime: string;
  durationHours: number;
  status: ReservationStatus;
  createdAt: string;
}

/** A booked slot as everyone may see it: it never says whose booking it is. */
export interface OccupiedSlot {
  id: string;
  stationId: string;
  startTime: string;
  endTime: string;
  isMine: boolean;
}
