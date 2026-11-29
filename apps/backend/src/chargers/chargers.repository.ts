import { Injectable } from '@nestjs/common';
import type { ChargingStation } from '@clearcharge/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ChargersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<ChargingStation[]> {
    return this.prisma.chargingStation.findMany({
      omit: { createdAt: true },
      orderBy: { code: 'asc' },
    });
  }
}
