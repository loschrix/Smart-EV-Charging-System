import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';

export async function createTestApp(): Promise<INestApplication> {
  // Tests delete reservations, so they must never reach a development database.
  if (!process.env.DATABASE_URL?.endsWith('/clearcharge_test')) {
    throw new Error('Tests may only use the throwaway test database');
  }
  process.env.CORS_ORIGINS = 'https://app.example';
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = module.createNestApplication({ logger: false });
  configureApp(app);
  await app.init();
  return app;
}
