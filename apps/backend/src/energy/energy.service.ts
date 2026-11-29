import { HttpStatus, Injectable } from '@nestjs/common';
import { type BestWindow, DAY_LABELS, type EnergyMix, TIME_ZONE } from '@clearcharge/shared';
import { AppException } from '../common/app.exception';
import { CarbonIntensityClient } from './carbon-intensity/carbon-intensity.client';
import { findBestWindow } from './domain/best-window';
import { buildDailyMix, findCleanestDate } from './domain/daily-mix';
import { coverageOf, gbDay, intervalsWithin, type Period } from './domain/gb-day';
import {
  cleanPercentageOf,
  type GenerationInterval,
  mean,
  roundPercentage,
  toCleanInterval,
  toSourceShares,
} from './domain/generation-interval';

/** The provider refreshes every half hour, so a few minutes of caching lose nothing. */
const CACHE_TTL_MS = 5 * 60_000;

@Injectable()
export class EnergyService {
  private cache?: { key: number; expiresAt: number; intervals: Promise<GenerationInterval[]> };

  constructor(private readonly client: CarbonIntensityClient) {}

  async getMix(now = new Date()): Promise<EnergyMix> {
    const intervals = await this.loadThreeDays(now);
    const days = DAY_LABELS.map((label, offset) =>
      buildDailyMix(label, gbDay(now, offset), intervals),
    );
    const current = intervals.find(({ from, to }) => from <= now && now < to);

    return {
      timeZone: TIME_ZONE,
      generatedAt: now.toISOString(),
      current: current
        ? { ...toCleanInterval(current), sources: toSourceShares(current.shares) }
        : null,
      days,
      cleanestDate: findCleanestDate(days),
    };
  }

  /** Searches tomorrow and the day after tomorrow, as far as the forecast reaches. */
  async getBestWindow(durationHours: number, now = new Date()): Promise<BestWindow> {
    const period: Period = { start: gbDay(now, 1).start, end: gbDay(now, 2).end };
    const intervals = intervalsWithin(await this.loadThreeDays(now), period);
    const coverage = coverageOf(intervals.length, period);

    const best = findBestWindow(intervals, durationHours);
    if (best === null) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'INSUFFICIENT_FORECAST',
        `There is not enough forecast data for a ${durationHours} h window.`,
        coverage,
      );
    }

    return {
      durationHours,
      start: best.start.toISOString(),
      end: best.end.toISOString(),
      cleanPercentage: roundPercentage(best.cleanPercentage),
      forecastAveragePercentage: roundPercentage(
        mean(intervals.map(({ shares }) => cleanPercentageOf(shares))),
      ),
      windowsEvaluated: best.windowsEvaluated,
      coverage,
      intervals: intervals.map(toCleanInterval),
      timeZone: TIME_ZONE,
    };
  }

  private loadThreeDays(now: Date): Promise<GenerationInterval[]> {
    const period: Period = { start: gbDay(now, 0).start, end: gbDay(now, 2).end };
    const key = period.start.getTime();
    if (this.cache?.key === key && this.cache.expiresAt > Date.now()) return this.cache.intervals;

    // Caching the promise also merges simultaneous requests into one upstream call.
    const intervals = this.client.fetchGeneration(period);
    const entry = { key, expiresAt: Date.now() + CACHE_TTL_MS, intervals };
    this.cache = entry;
    intervals.catch(() => {
      if (this.cache === entry) this.cache = undefined;
    });
    return intervals;
  }
}
