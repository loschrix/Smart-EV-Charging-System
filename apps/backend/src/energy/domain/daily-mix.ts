import { type DailyMix, type DayLabel, ENERGY_SOURCES } from '@clearcharge/shared';
import { coverageOf, type GbDay, intervalsWithin } from './gb-day';
import {
  cleanPercentageOf,
  type EnergyShares,
  type GenerationInterval,
  mean,
  roundPercentage,
  toCleanInterval,
  toSourceShares,
} from './generation-interval';

/**
 * Below this share of usable intervals a day is not compared with the others: a few night
 * hours without solar say little about the whole day.
 */
export const MIN_COVERAGE_FOR_COMPARISON = 0.5;

/** Averages the intervals that exist. Missing ones are reported in `coverage`, never counted as 0. */
export function buildDailyMix(
  label: DayLabel,
  day: GbDay,
  intervals: GenerationInterval[],
): DailyMix {
  const available = intervalsWithin(intervals, day);
  const coverage = coverageOf(available.length, day);
  if (available.length === 0) {
    return { date: day.date, label, cleanPercentage: null, sources: [], coverage, intervals: [] };
  }

  const averages = Object.fromEntries(
    ENERGY_SOURCES.map((source) => [source, mean(available.map(({ shares }) => shares[source]))]),
  ) as EnergyShares;

  return {
    date: day.date,
    label,
    cleanPercentage: roundPercentage(cleanPercentageOf(averages)),
    sources: toSourceShares(averages),
    coverage,
    intervals: available.map(toCleanInterval),
  };
}

export function findCleanestDate(days: DailyMix[]): string | null {
  let cleanest: { date: string; cleanPercentage: number } | null = null;
  for (const { date, cleanPercentage, coverage } of days) {
    if (cleanPercentage === null) continue;
    if (coverage.available / coverage.expected < MIN_COVERAGE_FOR_COMPARISON) continue;
    if (cleanest === null || cleanPercentage > cleanest.cleanPercentage) {
      cleanest = { date, cleanPercentage };
    }
  }
  return cleanest?.date ?? null;
}
