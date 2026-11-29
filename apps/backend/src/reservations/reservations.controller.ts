import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  type ApiSuccessBody,
  type CreateReservation,
  createReservationSchema,
  type OccupiedSlot,
  type Reservation,
  USER_ID_HEADER,
} from '@clearcharge/shared';
import { CurrentUserId } from '../common/current-user-id.decorator';
import { toOpenApiSchema } from '../common/swagger';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import {
  type OccupancyQuery,
  occupancyQuerySchema,
  reservationIdSchema,
} from './reservations.schemas';
import { ReservationsService } from './reservations.service';

@ApiTags('reservations')
@ApiHeader({
  name: USER_ID_HEADER,
  required: true,
  description: 'Anonymous browser identity, UUID.',
})
@ApiBadRequestResponse({ description: 'Invalid data, a start in the past or a missing identity.' })
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Get()
  @ApiOkResponse({ description: 'Reservations of the current user, cancelled ones included.' })
  async findMine(@CurrentUserId() userId: string): Promise<ApiSuccessBody<Reservation[]>> {
    return { data: await this.reservations.findMine(userId) };
  }

  @Get('occupancy')
  @ApiQuery({ name: 'from', schema: { type: 'string', format: 'date-time' } })
  @ApiQuery({ name: 'to', schema: { type: 'string', format: 'date-time' } })
  @ApiOkResponse({ description: 'Booked slots of every station, without their owners.' })
  async findOccupied(
    @CurrentUserId() userId: string,
    @Query(new ZodValidationPipe(occupancyQuerySchema)) { from, to }: OccupancyQuery,
  ): Promise<ApiSuccessBody<OccupiedSlot[]>> {
    return { data: await this.reservations.findOccupied(from, to, userId) };
  }

  @Post()
  @ApiBody({ schema: toOpenApiSchema(createReservationSchema) })
  @ApiCreatedResponse({ description: 'The reservation was created.' })
  @ApiNotFoundResponse({ description: 'The station does not exist.' })
  @ApiConflictResponse({ description: 'The station is already reserved in that time.' })
  async create(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(createReservationSchema)) input: CreateReservation,
  ): Promise<ApiSuccessBody<Reservation>> {
    return { data: await this.reservations.create(userId, input) };
  }

  @Delete(':id')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ description: 'The reservation was cancelled.' })
  @ApiNotFoundResponse({ description: 'The user has no such reservation.' })
  @ApiConflictResponse({ description: 'The reservation is already cancelled or has ended.' })
  async cancel(
    @CurrentUserId() userId: string,
    @Param('id', new ZodValidationPipe(reservationIdSchema)) id: string,
  ): Promise<ApiSuccessBody<Reservation>> {
    return { data: await this.reservations.cancel(id, userId) };
  }
}
