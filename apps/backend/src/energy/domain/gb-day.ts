import { type Coverage, TIME_ZONE } from '@clearcharge/shared';
import { DateTime } from 'luxon';
import { type GenerationInterval, INTERVAL_MINUTES } from './generation-interval';

export interface Period {
  start: Date;
  end: Date;
}

export interface GbDay extends Period {
  date: string;
}

/** A calendar day in Great Britain. It lasts 23 or 25 hours when the clocks change. */
export function gbDay(now: Date, offsetDays: number): GbDay {
  const start = DateTime.fromJSDate(now, { zone: TIME_ZONE })
    .startOf('day')
    .plus({ days: offsetDays });
  return {
    date: start.toFormat('yyyy-MM-dd'),
    start: start.toJSDate(),
    end: start.plus({ days: 1 }).toJSDate(),
  };
}

export const intervalsWithin = (
  intervals: GenerationInterval[],
  { start, end }: Period,
): GenerationInterval[] => intervals.filter(({ from, to }) => from >= start && to <= end);

export function coverageOf(available: number, { start, end }: Period): Coverage {
  const expected = (end.getTime() - start.getTime()) / (INTERVAL_MINUTES * 60_000);
  return { available, expected, isComplete: available === expected };
}
