import { Module } from '@nestjs/common';
import { ChargersModule } from './chargers/chargers.module';
import { ConfigModule } from './config/config.module';
import { EnergyModule } from './energy/energy.module';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { ReservationsModule } from './reservations/reservations.module';

@Module({
  imports: [ConfigModule, PrismaModule, ChargersModule, EnergyModule, ReservationsModule],
  controllers: [HealthController],
})
export class AppModule {}
