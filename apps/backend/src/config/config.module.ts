import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { Global, Module } from '@nestjs/common';
import { parseEnv } from './env';

export const ENV = Symbol('ENV');

@Global()
@Module({
  providers: [
    {
      provide: ENV,
      useFactory: () => {
        if (existsSync('.env')) loadEnvFile('.env');
        return parseEnv(process.env);
      },
    },
  ],
  exports: [ENV],
})
export class ConfigModule {}
