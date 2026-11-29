import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { AppException } from '../../common/app.exception';
import { ENV } from '../../config/config.module';
import type { Env } from '../../config/env';
import { intervalsWithin, type Period } from '../domain/gb-day';
import type { GenerationInterval } from '../domain/generation-interval';
import { generationResponseSchema, parseIntervals } from './generation-response';

const MAX_ATTEMPTS = 2;

/** The API works in minutes and rejects seconds. */
const toApiTimestamp = (date: Date): string => `${date.toISOString().slice(0, 16)}Z`;

/** The only place that knows the Carbon Intensity API. */
@Injectable()
export class CarbonIntensityClient {
  private readonly logger = new Logger(CarbonIntensityClient.name);

  constructor(@Inject(ENV) private readonly env: Env) {}

  async fetchGeneration(period: Period): Promise<GenerationInterval[]> {
    const url = `${this.env.CARBON_INTENSITY_BASE_URL}/generation/${toApiTimestamp(period.start)}/${toApiTimestamp(period.end)}`;
    const response = await this.request(url);

    const body = await response.json().catch(() => undefined);
    const parsed = generationResponseSchema.safeParse(body);
    if (!parsed.success) throw this.invalidResponse();

    const { intervals, invalidCount } = parseIntervals(parsed.data.data);
    if (invalidCount > 0) this.logger.warn(`Ignored ${invalidCount} invalid intervals`);
    if (intervals.length === 0 && invalidCount > 0) throw this.invalidResponse();

    // The API also returns the interval that ends exactly at `from`.
    return intervalsWithin(intervals, period);
  }

  private async request(url: string): Promise<Response> {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      try {
        const response = await fetch(url, {
          headers: { accept: 'application/json' },
          signal: AbortSignal.timeout(this.env.CARBON_INTENSITY_TIMEOUT_MS),
        });
        if (response.ok) return response;
        this.logger.warn(`Attempt ${attempt}: Carbon Intensity API returned ${response.status}`);
      } catch (error) {
        this.logger.warn(`Attempt ${attempt}: Carbon Intensity API failed: ${String(error)}`);
      }
    }
    throw new AppException(
      HttpStatus.SERVICE_UNAVAILABLE,
      'ENERGY_API_UNAVAILABLE',
      'The energy data provider is not available right now.',
    );
  }

  private invalidResponse(): AppException {
    return new AppException(
      HttpStatus.BAD_GATEWAY,
      'ENERGY_API_INVALID_RESPONSE',
      'The energy data provider returned data we could not read.',
    );
  }
}
