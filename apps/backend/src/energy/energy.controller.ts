import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiQuery,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import {
  type ApiSuccessBody,
  type BestWindow,
  durationHoursSchema,
  type EnergyMix,
  MAX_DURATION_HOURS,
  MIN_DURATION_HOURS,
} from '@clearcharge/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { EnergyService } from './energy.service';

@ApiTags('energy')
@ApiServiceUnavailableResponse({ description: 'The energy data provider is down.' })
@ApiBadGatewayResponse({ description: 'The energy data provider sent unreadable data.' })
@Controller('energy')
export class EnergyController {
  constructor(private readonly energy: EnergyService) {}

  @Get('mix')
  @ApiOkResponse({ description: 'Average mix for today, tomorrow and the day after tomorrow.' })
  async getMix(): Promise<ApiSuccessBody<EnergyMix>> {
    return { data: await this.energy.getMix() };
  }

  @Get('best-window')
  @ApiQuery({
    name: 'duration',
    description: 'Charging time in full hours.',
    schema: { type: 'integer', minimum: MIN_DURATION_HOURS, maximum: MAX_DURATION_HOURS },
  })
  @ApiOkResponse({ description: 'The cleanest window in the next two days.' })
  @ApiBadRequestResponse({ description: 'The duration is not a full number from 1 to 6.' })
  @ApiUnprocessableEntityResponse({ description: 'The forecast is too short for this duration.' })
  async getBestWindow(
    @Query('duration', new ZodValidationPipe(z.coerce.number().pipe(durationHoursSchema)))
    duration: number,
  ): Promise<ApiSuccessBody<BestWindow>> {
    return { data: await this.energy.getBestWindow(duration) };
  }
}
