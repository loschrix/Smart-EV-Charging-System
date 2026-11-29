import { Module } from '@nestjs/common';
import { CarbonIntensityClient } from './carbon-intensity/carbon-intensity.client';
import { EnergyController } from './energy.controller';
import { EnergyService } from './energy.service';

@Module({ controllers: [EnergyController], providers: [EnergyService, CarbonIntensityClient] })
export class EnergyModule {}
