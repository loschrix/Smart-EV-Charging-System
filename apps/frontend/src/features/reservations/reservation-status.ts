import type { Reservation } from '@clearcharge/shared';

export type DisplayStatus = Reservation['status'] | 'ENDED';

export const displayStatus = ({ status, endTime }: Reservation, now: Date): DisplayStatus =>
  status === 'ACTIVE' && Date.parse(endTime) <= now.getTime() ? 'ENDED' : status;

export const isUpcoming = (reservation: Reservation, now: Date) =>
  displayStatus(reservation, now) === 'ACTIVE';
