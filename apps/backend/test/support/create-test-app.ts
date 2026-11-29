import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { TEST_DATABASE_URL } from './test-database-url';

export async function createTestApp(): Promise<INestApplication> {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.CORS_ORIGINS = 'https://app.example';
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = module.createNestApplication({ logger: false });
  configureApp(app);
  await app.init();
  return app;
}
