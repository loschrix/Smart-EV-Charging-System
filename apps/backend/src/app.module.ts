import { Module } from '@nestjs/common';
import { ChargersModule } from './chargers/chargers.module';
import { ConfigModule } from './config/config.module';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [ConfigModule, PrismaModule, ChargersModule],
  controllers: [HealthController],
})
export class AppModule {}
