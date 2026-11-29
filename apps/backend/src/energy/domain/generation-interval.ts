import {
  CLEAN_SOURCES,
  type CleanInterval,
  ENERGY_SOURCES,
  type EnergySource,
  isCleanSource,
  type SourceShare,
} from '@clearcharge/shared';

export const INTERVAL_MINUTES = 30;
export const INTERVALS_PER_HOUR = 60 / INTERVAL_MINUTES;

export type EnergyShares = Record<EnergySource, number>;

/** One usable half hour of the generation mix. */
export interface GenerationInterval {
  from: Date;
  to: Date;
  shares: EnergyShares;
}

export const cleanPercentageOf = (shares: EnergyShares): number =>
  CLEAN_SOURCES.reduce((sum, source) => sum + shares[source], 0);

export const mean = (values: number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

/** Rounding happens only here, at the edge, so averages keep full precision. */
export const roundPercentage = (value: number): number => Math.round(value * 100) / 100;

export const toSourceShares = (shares: EnergyShares): SourceShare[] =>
  ENERGY_SOURCES.map((source) => ({
    source,
    percentage: roundPercentage(shares[source]),
    isClean: isCleanSource(source),
  }));

export const toCleanInterval = ({ from, to, shares }: GenerationInterval): CleanInterval => ({
  from: from.toISOString(),
  to: to.toISOString(),
  cleanPercentage: roundPercentage(cleanPercentageOf(shares)),
});
