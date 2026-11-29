import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ApiSuccessBody, ChargingStation } from '@clearcharge/shared';
import { ChargersRepository } from './chargers.repository';

@ApiTags('chargers')
@Controller('chargers')
export class ChargersController {
  constructor(private readonly chargers: ChargersRepository) {}

  @Get()
  @ApiOkResponse({ description: 'All charging stations, ordered by code.' })
  async findAll(): Promise<ApiSuccessBody<ChargingStation[]>> {
    return { data: await this.chargers.findAll() };
  }
}
