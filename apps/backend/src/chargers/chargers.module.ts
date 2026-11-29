import { Module } from '@nestjs/common';
import { ChargersController } from './chargers.controller';
import { ChargersRepository } from './chargers.repository';

@Module({ controllers: [ChargersController], providers: [ChargersRepository] })
export class ChargersModule {}
