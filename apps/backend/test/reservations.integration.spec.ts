import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { type ChargingStation, USER_ID_HEADER } from '@clearcharge/shared';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './support/create-test-app';

const HOUR = 3_600_000;

describe('Reservations API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let stationId: string;
  let otherStationId: string;
  const user = randomUUID();

  /** A time in the future, in whole hours from a fixed base. */
  const base = Math.ceil(Date.now() / HOUR) * HOUR + 24 * HOUR;
  const at = (hours: number) => new Date(base + hours * HOUR).toISOString();

  const post = (body: object, userId = user) =>
    request(app.getHttpServer()).post('/api/reservations').set(USER_ID_HEADER, userId).send(body);
  const book = (startHour: number, durationHours: number, station = stationId, userId = user) =>
    post({ stationId: station, startTime: at(startHour), durationHours }, userId);
  const list = (userId = user) =>
    request(app.getHttpServer()).get('/api/reservations').set(USER_ID_HEADER, userId);
  const cancel = (id: string, userId = user) =>
    request(app.getHttpServer()).delete(`/api/reservations/${id}`).set(USER_ID_HEADER, userId);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    const { body } = await request(app.getHttpServer()).get('/api/chargers');
    const [first, second] = body.data as ChargingStation[];
    if (!first || !second) throw new Error('The seed must create stations');
    stationId = first.id;
    otherStationId = second.id;
  });
  beforeEach(() => prisma.reservation.deleteMany());
  afterAll(() => app.close());

  describe('creating', () => {
    it('stores a reservation and returns 201', async () => {
      const { body } = await book(0, 3).expect(201);
      expect(body.data).toMatchObject({
        station: { id: stationId },
        startTime: at(0),
        endTime: at(3),
        durationHours: 3,
        status: 'ACTIVE',
      });

      // Read past Prisma: the instant in PostgreSQL itself must be right.
      const [row] = await prisma.$queryRaw<{ epoch: number }[]>`
        SELECT EXTRACT(EPOCH FROM start_time)::float8 AS epoch FROM reservations`;
      expect((row?.epoch ?? 0) * 1000).toBe(base);
    });

    it('understands an offset in the start time', async () => {
      const startTime = at(0).replace('.000Z', '+00:00');
      const { body } = await post({ stationId, startTime, durationHours: 1 }).expect(201);
      expect(body.data.startTime).toBe(at(0));
    });

    it('rejects a start in the past', async () => {
      const startTime = new Date(Date.now() - 60_000).toISOString();
      const { body } = await post({ stationId, startTime, durationHours: 1 }).expect(400);
      expect(body.error.code).toBe('RESERVATION_IN_PAST');
    });

    it.each([0, 7, -1, 1.5, '2', null, undefined])(
      'rejects the duration %p',
      async (durationHours) => {
        const { body } = await post({ stationId, startTime: at(0), durationHours }).expect(400);
        expect(body.error.code).toBe('VALIDATION_ERROR');
        expect(body.error.details[0].path).toBe('durationHours');
      },
    );

    it.each([1, 2, 3, 4, 5, 6])('accepts the duration %i h', async (durationHours) => {
      await book(0, durationHours).expect(201);
    });

    it('rejects a start time without a time zone', async () => {
      await post({ stationId, startTime: '2099-01-01T10:00:00', durationHours: 1 }).expect(400);
    });

    it('answers 404 to an unknown station', async () => {
      const { body } = await book(0, 1, randomUUID()).expect(404);
      expect(body.error.code).toBe('STATION_NOT_FOUND');
    });

    it('answers 400 without an identity or with malformed JSON', async () => {
      const noIdentity = await request(app.getHttpServer()).post('/api/reservations').expect(400);
      expect(noIdentity.body.error.code).toBe('IDENTITY_REQUIRED');

      const malformed = await request(app.getHttpServer())
        .post('/api/reservations')
        .set(USER_ID_HEADER, user)
        .set('content-type', 'application/json')
        .send('{oops')
        .expect(400);
      expect(malformed.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('conflicts', () => {
    it.each([
      ['the same time', 10, 2],
      ['overlapping the start', 9, 2],
      ['overlapping the end', 11, 2],
      ['inside', 11, 1],
      ['around', 9, 5],
    ])('answers 409 to a reservation %s', async (_, startHour, duration) => {
      await book(10, 2).expect(201);
      const { body } = await book(startHour, duration, stationId, randomUUID()).expect(409);
      expect(body.error.code).toBe('RESERVATION_CONFLICT');
    });

    it('allows back-to-back reservations', async () => {
      await book(10, 2).expect(201);
      await book(8, 2).expect(201);
      await book(12, 2).expect(201);
    });

    it('allows different stations at the same time', async () => {
      await book(10, 2).expect(201);
      await book(10, 2, otherStationId).expect(201);
    });

    it('lets exactly one of many simultaneous requests win', async () => {
      const responses = await Promise.all(
        Array.from({ length: 12 }, (_, index) =>
          book(10 + (index % 2), 3, stationId, randomUUID()),
        ),
      );
      const statuses = responses.map(({ status }) => status).sort();
      expect(statuses).toEqual([201, ...Array<number>(11).fill(409)]);
      expect(await prisma.reservation.count()).toBe(1);
    });

    it('is protected by the database even without the service', async () => {
      await book(10, 2).expect(201);
      await expect(
        prisma.reservation.create({
          data: {
            userId: user,
            chargingStationId: stationId,
            startTime: at(11),
            endTime: at(12),
          },
        }),
      ).rejects.toThrow();
    });

    it('is protected by the database against wrong durations', async () => {
      await book(0, 1).expect(201);
      await expect(
        prisma.reservation.create({
          data: { userId: user, chargingStationId: stationId, startTime: at(20), endTime: at(27) },
        }),
      ).rejects.toThrow();
    });
  });

  describe('viewing', () => {
    it('lists only own reservations, soonest first', async () => {
      await book(20, 1).expect(201);
      await book(5, 1).expect(201);
      await book(10, 1, stationId, randomUUID()).expect(201);

      const { body } = await list().expect(200);
      expect(body.data.map((item: { startTime: string }) => item.startTime)).toEqual([
        at(5),
        at(20),
      ]);
    });

    it('shows occupancy of everyone without revealing owners', async () => {
      await book(5, 1).expect(201);
      await book(10, 1, stationId, randomUUID()).expect(201);
      const { body: cancelled } = await book(15, 1);
      await cancel(cancelled.data.id).expect(200);

      const { body } = await request(app.getHttpServer())
        .get('/api/reservations/occupancy')
        .query({ from: at(0), to: at(48) })
        .set(USER_ID_HEADER, user)
        .expect(200);

      expect(body.data.map((slot: { isMine: boolean }) => slot.isMine)).toEqual([true, false]);
      expect(Object.keys(body.data[0]).sort()).toEqual([
        'endTime',
        'id',
        'isMine',
        'startTime',
        'stationId',
      ]);
    });

    it.each([
      ['reversed', 10, 0],
      ['too long', 0, 24 * 90],
    ])('rejects a %s occupancy range', async (_, from, to) => {
      await request(app.getHttpServer())
        .get('/api/reservations/occupancy')
        .query({ from: at(from), to: at(to) })
        .set(USER_ID_HEADER, user)
        .expect(400);
    });
  });

  describe('cancelling', () => {
    it('keeps the row, changes its status and frees the slot', async () => {
      const { body } = await book(10, 2).expect(201);
      const cancelled = await cancel(body.data.id).expect(200);
      expect(cancelled.body.data.status).toBe('CANCELLED');

      const row = await prisma.reservation.findUniqueOrThrow({ where: { id: body.data.id } });
      expect(row.status).toBe('CANCELLED');

      await book(10, 2, stationId, randomUUID()).expect(201);
    });

    it('answers 409 when already cancelled', async () => {
      const { body } = await book(10, 2);
      await cancel(body.data.id).expect(200);
      const again = await cancel(body.data.id).expect(409);
      expect(again.body.error.code).toBe('RESERVATION_ALREADY_CANCELLED');
    });

    it('answers 409 when the reservation has ended', async () => {
      const { body } = await book(10, 2);
      await prisma.reservation.update({
        where: { id: body.data.id },
        data: { startTime: at(-72), endTime: at(-71) },
      });
      const { body: error } = await cancel(body.data.id).expect(409);
      expect(error.error.code).toBe('RESERVATION_ENDED');
    });

    it("answers 404 to somebody else's or an unknown reservation", async () => {
      const { body } = await book(10, 2);
      await cancel(body.data.id, randomUUID()).expect(404);
      await cancel(randomUUID()).expect(404);
      expect((await list()).body.data[0].status).toBe('ACTIVE');
    });

    it('answers 400 to a malformed id', async () => {
      await cancel('not-a-uuid').expect(400);
    });
  });
});
