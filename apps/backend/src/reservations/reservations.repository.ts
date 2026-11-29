import { Injectable } from '@nestjs/common';
import type { OccupiedSlot, Reservation } from '@clearcharge/shared';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface NewReservation {
  userId: string;
  stationId: string;
  startTime: Date;
  endTime: Date;
}

const WITH_STATION = {
  chargingStation: { select: { id: true, code: true, name: true, location: true } },
} satisfies Prisma.ReservationInclude;

type ReservationRow = Prisma.ReservationGetPayload<{ include: typeof WITH_STATION }>;

const HOUR_MS = 3_600_000;

const toReservation = (row: ReservationRow): Reservation => ({
  id: row.id,
  station: row.chargingStation,
  startTime: row.startTime.toISOString(),
  endTime: row.endTime.toISOString(),
  durationHours: (row.endTime.getTime() - row.startTime.getTime()) / HOUR_MS,
  status: row.status,
  createdAt: row.createdAt.toISOString(),
});

@Injectable()
export class ReservationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Returns null when the station does not exist. Throws when the slot is taken, see
   * `isOverlapError`. The row lock queues attempts for one station, because two concurrent
   * inserts could otherwise deadlock while checking the exclusion constraint. The constraint
   * stays the real guarantee.
   */
  create({ userId, stationId, startTime, endTime }: NewReservation): Promise<Reservation | null> {
    return this.prisma.$transaction(async (tx) => {
      const stations = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM charging_stations WHERE id = ${stationId}::uuid FOR UPDATE`;
      if (stations.length === 0) return null;

      await tx.user.upsert({ where: { id: userId }, create: { id: userId }, update: {} });
      const row = await tx.reservation.create({
        data: { userId, chargingStationId: stationId, startTime, endTime },
        include: WITH_STATION,
      });
      return toReservation(row);
    });
  }

  async findByUser(userId: string): Promise<Reservation[]> {
    const rows = await this.prisma.reservation.findMany({
      where: { userId },
      include: WITH_STATION,
      orderBy: { startTime: 'asc' },
    });
    return rows.map(toReservation);
  }

  async findOwned(id: string, userId: string): Promise<Reservation | null> {
    const row = await this.prisma.reservation.findFirst({
      where: { id, userId },
      include: WITH_STATION,
    });
    return row && toReservation(row);
  }

  async findOccupied(from: Date, to: Date, userId: string): Promise<OccupiedSlot[]> {
    const rows = await this.prisma.reservation.findMany({
      where: { status: 'ACTIVE', startTime: { lt: to }, endTime: { gt: from } },
      orderBy: { startTime: 'asc' },
    });
    return rows.map((row) => ({
      id: row.id,
      stationId: row.chargingStationId,
      startTime: row.startTime.toISOString(),
      endTime: row.endTime.toISOString(),
      isMine: row.userId === userId,
    }));
  }

  /** One conditional update, so two simultaneous cancellations cannot both succeed. */
  async cancel(id: string, userId: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.reservation.updateMany({
      where: { id, userId, status: 'ACTIVE', endTime: { gt: now } },
      data: { status: 'CANCELLED' },
    });
    return count === 1;
  }
}
