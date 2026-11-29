import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOkResponse({ description: 'The API and its database respond.' })
  @ApiServiceUnavailableResponse({ description: 'The database is not reachable.' })
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { data: { status: 'ok' } };
  }
}
