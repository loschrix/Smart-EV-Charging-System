import { ENERGY_SOURCES } from '@clearcharge/shared';
import type { EnergyShares, GenerationInterval } from '../../src/energy/domain/generation-interval';

const HALF_HOUR = 30 * 60_000;

/** A mix with the given clean share, all of it wind, and gas for the rest. */
export const sharesWithClean = (clean: number): EnergyShares => ({
  ...(Object.fromEntries(ENERGY_SOURCES.map((source) => [source, 0])) as EnergyShares),
  wind: clean,
  gas: 100 - clean,
});

export function intervalAt(from: string, shares: EnergyShares): GenerationInterval {
  const start = new Date(from);
  return { from: start, to: new Date(start.getTime() + HALF_HOUR), shares };
}

/** Consecutive half hours, one per clean share given. */
export const intervalsFrom = (start: string, cleanShares: number[]): GenerationInterval[] =>
  cleanShares.map((clean, index) =>
    intervalAt(
      new Date(new Date(start).getTime() + index * HALF_HOUR).toISOString(),
      sharesWithClean(clean),
    ),
  );

const apiTimestamp = (date: Date) => `${date.toISOString().slice(0, 16)}Z`;

/** The same interval in the format of the Carbon Intensity API. */
export const toApiEntry = ({ from, to, shares }: GenerationInterval) => ({
  from: apiTimestamp(from),
  to: apiTimestamp(to),
  generationmix: Object.entries(shares).map(([fuel, perc]) => ({ fuel, perc })),
});
