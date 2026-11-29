import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { gbDay } from '../src/energy/domain/gb-day';
import { createTestApp } from './support/create-test-app';
import { intervalsFrom, toApiEntry } from './support/energy-fixtures';

type Reply = { status?: number; body: string } | 'hang' | 'disconnect';

describe('Energy API', () => {
  let provider: Server;
  let app: INestApplication;
  let replies: Reply[];
  let providerCalls: string[];

  beforeAll(async () => {
    provider = createServer((req, res) => {
      providerCalls.push(req.url ?? '');
      const reply = replies.length > 1 ? replies.shift() : replies[0];
      if (reply === undefined || reply === 'hang') return;
      if (reply === 'disconnect') {
        req.socket.destroy();
        return;
      }
      res.writeHead(reply.status ?? 200, { 'content-type': 'application/json' });
      res.end(reply.body);
    });
    await new Promise<void>((resolve) => provider.listen(0, resolve));
    const { port } = provider.address() as AddressInfo;
    process.env.CARBON_INTENSITY_BASE_URL = `http://localhost:${port}`;
    process.env.CARBON_INTENSITY_TIMEOUT_MS = '300';
  });
  afterAll(() => {
    provider.closeAllConnections();
    provider.close();
  });

  // A fresh app per test starts with an empty cache.
  beforeEach(async () => {
    providerCalls = [];
    app = await createTestApp();
  });
  afterEach(() => app.close());

  const json = (data: unknown): Reply => ({ body: JSON.stringify({ data }) });
  const get = (path: string) => request(app.getHttpServer()).get(path);

  /** Three days starting today in Great Britain, with the API's extra leading interval. */
  const forecast = (clean: number[]) => {
    const start = gbDay(new Date(), 0).start;
    const leading = new Date(start.getTime() - 30 * 60_000).toISOString();
    return intervalsFrom(leading, [0, ...clean]).map(toApiEntry);
  };
  const threeDays = [
    ...Array<number>(48).fill(40),
    ...Array<number>(48).fill(60),
    ...Array<number>(31).fill(80),
  ];

  describe('GET /api/energy/mix', () => {
    it('returns three days, the cleanest one and the incomplete coverage', async () => {
      replies = [json(forecast(threeDays))];
      const { body } = await get('/api/energy/mix').expect(200);

      expect(body.data.days.map((day: { label: string }) => day.label)).toEqual([
        'today',
        'tomorrow',
        'dayAfterTomorrow',
      ]);
      expect(body.data.days.map((day: { cleanPercentage: number }) => day.cleanPercentage)).toEqual(
        [40, 60, 80],
      );
      expect(body.data.days[2].coverage).toEqual({
        available: 31,
        expected: 48,
        isComplete: false,
      });
      expect(body.data.cleanestDate).toBe(body.data.days[2].date);
      expect(body.data.current.cleanPercentage).toBe(40);
    });

    it('asks for the three days in UTC minutes and caches the answer', async () => {
      replies = [json(forecast(threeDays))];
      await Promise.all([get('/api/energy/mix'), get('/api/energy/best-window?duration=2')]);

      expect(providerCalls).toHaveLength(1);
      expect(providerCalls[0]).toMatch(
        /^\/generation\/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z\/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/,
      );
    });

    it('drops broken intervals and keeps the rest', async () => {
      const entries: unknown[] = forecast(threeDays);
      entries[1] = { from: 'yesterday', to: null, generationmix: [] };
      entries[2] = { ...(entries[2] as object), generationmix: [{ fuel: 'wind', perc: 40 }] };
      entries[3] = { ...(entries[3] as object), generationmix: [{ fuel: 'wind', perc: null }] };
      replies = [json(entries)];

      const { body } = await get('/api/energy/mix').expect(200);
      expect(body.data.days[0].coverage.available).toBe(45);
      expect(body.data.days[0].cleanPercentage).toBe(40);
    });

    it('accepts an empty forecast without inventing numbers', async () => {
      replies = [json([])];
      const { body } = await get('/api/energy/mix').expect(200);
      expect(body.data.current).toBeNull();
      expect(body.data.cleanestDate).toBeNull();
      expect(body.data.days[0].cleanPercentage).toBeNull();
    });

    it.each<[string, Reply]>([
      ['text that is not JSON', { body: '<html>' }],
      ['another structure', { body: '{"result":[]}' }],
      ['only broken intervals', json([{ from: 'x' }])],
    ])('answers 502 to %s', async (_, reply) => {
      replies = [reply];
      const { body } = await get('/api/energy/mix').expect(502);
      expect(body.error.code).toBe('ENERGY_API_INVALID_RESPONSE');
    });

    it.each<[string, Reply]>([
      ['an error status', { status: 500, body: '{}' }],
      ['a dropped connection', 'disconnect'],
      ['a timeout', 'hang'],
    ])('answers 503 after retrying on %s', async (_, reply) => {
      replies = [reply];
      const { body } = await get('/api/energy/mix').expect(503);
      expect(body.error.code).toBe('ENERGY_API_UNAVAILABLE');
      expect(providerCalls).toHaveLength(2);
    });

    it('recovers when the retry succeeds', async () => {
      replies = [{ status: 500, body: '{}' }, json(forecast(threeDays))];
      await get('/api/energy/mix').expect(200);
    });

    it('does not cache failures', async () => {
      replies = [{ status: 500, body: '{}' }];
      await get('/api/energy/mix').expect(503);
      replies = [json(forecast(threeDays))];
      await get('/api/energy/mix').expect(200);
    });
  });

  describe('GET /api/energy/best-window', () => {
    it('finds a window that crosses midnight and ignores a cleaner today', async () => {
      const clean = [...Array<number>(48).fill(99), ...Array<number>(96).fill(20)];
      clean.fill(90, 48 + 46, 48 + 50);
      replies = [json(forecast(clean))];

      const { body } = await get('/api/energy/best-window?duration=2').expect(200);

      const midnight = gbDay(new Date(), 2).start.getTime();
      expect(new Date(body.data.start).getTime()).toBe(midnight - 3_600_000);
      expect(new Date(body.data.end).getTime()).toBe(midnight + 3_600_000);
      expect(body.data.cleanPercentage).toBe(90);
      expect(body.data.forecastAveragePercentage).toBeLessThan(90);
    });

    it('reports a partial forecast', async () => {
      replies = [json(forecast(threeDays))];
      const { body } = await get('/api/energy/best-window?duration=6').expect(200);
      expect(body.data.coverage).toEqual({ available: 79, expected: 96, isComplete: false });
    });

    it('answers 422 when the forecast is too short', async () => {
      replies = [json(forecast([...Array<number>(48).fill(50), 60, 60, 60]))];
      const { body } = await get('/api/energy/best-window?duration=2').expect(422);
      expect(body.error.code).toBe('INSUFFICIENT_FORECAST');
    });

    it.each(['', '?duration=', '?duration=0', '?duration=7', '?duration=2.5', '?duration=abc'])(
      'answers 400 to "%s"',
      async (query) => {
        const { body } = await get(`/api/energy/best-window${query}`).expect(400);
        expect(body.error.code).toBe('VALIDATION_ERROR');
        expect(providerCalls).toHaveLength(0);
      },
    );
  });
});
