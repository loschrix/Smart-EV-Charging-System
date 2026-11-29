import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/create-test-app';

describe('API foundation', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app.close());

  it('reports health including the database', async () => {
    await request(app.getHttpServer())
      .get('/api/health')
      .expect(200, { data: { status: 'ok' } });
  });

  it('lists the seeded stations', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/chargers').expect(200);
    expect(body.data.length).toBeGreaterThanOrEqual(3);
    for (const station of body.data) {
      expect(station).toMatchObject({
        id: expect.any(String),
        code: expect.any(String),
        name: expect.any(String),
        location: expect.any(String),
      });
    }
  });

  it('returns the error envelope for unknown routes', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/nope').expect(404);
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('allows only the configured CORS origin', async () => {
    const allowed = await request(app.getHttpServer())
      .get('/api/chargers')
      .set('Origin', 'https://app.example');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://app.example');

    const other = await request(app.getHttpServer())
      .get('/api/chargers')
      .set('Origin', 'https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('serves the OpenAPI document', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/docs-json').expect(200);
    expect(Object.keys(body.paths)).toContain('/api/chargers');
  });
});
