import { ENERGY_SOURCES, type EnergySource } from '@clearcharge/shared';
import { z } from 'zod';
import {
  type EnergyShares,
  type GenerationInterval,
  INTERVAL_MINUTES,
} from '../domain/generation-interval';

/** Published shares are rounded to 0.1, so nine of them drift slightly from 100. */
const TOTAL_TOLERANCE = 1;

const timestampSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/)
  .transform((value) => new Date(value))
  .refine((date) => !Number.isNaN(date.getTime()), 'Invalid date');

const intervalSchema = z
  .object({
    from: timestampSchema,
    to: timestampSchema,
    generationmix: z.array(z.object({ fuel: z.string(), perc: z.number().min(0).max(100) })),
  })
  .refine(
    ({ from, to }) => to.getTime() - from.getTime() === INTERVAL_MINUTES * 60_000,
    'An interval must last 30 minutes',
  )
  .refine(({ generationmix }) => {
    const total = generationmix.reduce((sum, { perc }) => sum + perc, 0);
    return Math.abs(total - 100) <= TOTAL_TOLERANCE;
  }, 'Shares must add up to 100');

/** Entries stay unknown here, so one broken interval does not discard the whole response. */
export const generationResponseSchema = z.object({ data: z.array(z.unknown()) });

const isEnergySource = (fuel: string): fuel is EnergySource =>
  (ENERGY_SOURCES as readonly string[]).includes(fuel);

/**
 * A fuel absent from an interval really is 0 here: the schema has already checked that the
 * listed shares make up the whole mix. A fuel we do not know counts as "other" (not clean).
 */
function toShares(mix: { fuel: string; perc: number }[]): EnergyShares {
  const shares = Object.fromEntries(ENERGY_SOURCES.map((source) => [source, 0])) as EnergyShares;
  for (const { fuel, perc } of mix) {
    shares[isEnergySource(fuel) ? fuel : 'other'] += perc;
  }
  return shares;
}

/** Returns the usable intervals sorted by time, without duplicates, and how many were unusable. */
export function parseIntervals(entries: unknown[]): {
  intervals: GenerationInterval[];
  invalidCount: number;
} {
  const byStart = new Map<number, GenerationInterval>();
  let invalidCount = 0;

  for (const entry of entries) {
    const result = intervalSchema.safeParse(entry);
    if (!result.success) {
      invalidCount += 1;
      continue;
    }
    const { from, to, generationmix } = result.data;
    byStart.set(from.getTime(), { from, to, shares: toShares(generationmix) });
  }

  const intervals = [...byStart.values()].sort((a, b) => a.from.getTime() - b.from.getTime());
  return { intervals, invalidCount };
}
