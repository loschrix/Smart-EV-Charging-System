import { HttpStatus, Injectable } from '@nestjs/common';
import type { CreateReservation, OccupiedSlot, Reservation } from '@clearcharge/shared';
import { AppException } from '../common/app.exception';
import { isOverlapError } from './overlap-error';
import { ReservationsRepository } from './reservations.repository';

const HOUR_MS = 3_600_000;

@Injectable()
export class ReservationsService {
  constructor(private readonly reservations: ReservationsRepository) {}

  async create(
    userId: string,
    { stationId, startTime, durationHours }: CreateReservation,
  ): Promise<Reservation> {
    const start = new Date(startTime);
    if (start.getTime() < Date.now()) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'RESERVATION_IN_PAST',
        'A reservation cannot start in the past.',
      );
    }

    const reservation = await this.reservations
      .create({
        userId,
        stationId,
        startTime: start,
        endTime: new Date(start.getTime() + durationHours * HOUR_MS),
      })
      .catch((error: unknown) => {
        if (!isOverlapError(error)) throw error;
        throw new AppException(
          HttpStatus.CONFLICT,
          'RESERVATION_CONFLICT',
          'This station is already reserved in the selected time.',
        );
      });

    if (reservation === null) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        'STATION_NOT_FOUND',
        'This charging station does not exist.',
      );
    }
    return reservation;
  }

  findMine(userId: string): Promise<Reservation[]> {
    return this.reservations.findByUser(userId);
  }

  findOccupied(from: Date, to: Date, userId: string): Promise<OccupiedSlot[]> {
    return this.reservations.findOccupied(from, to, userId);
  }

  async cancel(id: string, userId: string): Promise<Reservation> {
    const wasCancelled = await this.reservations.cancel(id, userId, new Date());
    const reservation = await this.reservations.findOwned(id, userId);

    if (reservation === null) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        'RESERVATION_NOT_FOUND',
        'This reservation does not exist.',
      );
    }
    if (wasCancelled) return reservation;

    throw reservation.status === 'CANCELLED'
      ? new AppException(
          HttpStatus.CONFLICT,
          'RESERVATION_ALREADY_CANCELLED',
          'This reservation is already cancelled.',
        )
      : new AppException(
          HttpStatus.CONFLICT,
          'RESERVATION_ENDED',
          'A reservation that has ended cannot be cancelled.',
        );
  }
}
