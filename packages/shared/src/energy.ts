/** Days, reservations and forecasts are all presented in the local time of Great Britain. */
export const TIME_ZONE = 'Europe/London';

export const CLEAN_SOURCES = ['wind', 'biomass', 'hydro', 'solar', 'nuclear'] as const;
export const NON_CLEAN_SOURCES = ['gas', 'imports', 'coal', 'other'] as const;
export const ENERGY_SOURCES = [...CLEAN_SOURCES, ...NON_CLEAN_SOURCES] as const;

export type CleanSource = (typeof CLEAN_SOURCES)[number];
export type EnergySource = (typeof ENERGY_SOURCES)[number];

export const isCleanSource = (source: EnergySource): source is CleanSource =>
  (CLEAN_SOURCES as readonly EnergySource[]).includes(source);

export interface SourceShare {
  source: EnergySource;
  percentage: number;
  isClean: boolean;
}

/** How many half-hour intervals were usable out of how many the period contains. */
export interface Coverage {
  available: number;
  expected: number;
  isComplete: boolean;
}

export interface CleanInterval {
  from: string;
  to: string;
  cleanPercentage: number;
}

export interface CurrentMix extends CleanInterval {
  sources: SourceShare[];
}

export const DAY_LABELS = ['today', 'tomorrow', 'dayAfterTomorrow'] as const;
export type DayLabel = (typeof DAY_LABELS)[number];

export interface DailyMix {
  /** Calendar date in Great Britain, YYYY-MM-DD. */
  date: string;
  label: DayLabel;
  /** null when no usable interval exists for that day. */
  cleanPercentage: number | null;
  sources: SourceShare[];
  coverage: Coverage;
  intervals: CleanInterval[];
}

export interface EnergyMix {
  timeZone: string;
  generatedAt: string;
  current: CurrentMix | null;
  days: DailyMix[];
  /** Highest clean share among days with enough coverage to compare fairly. */
  cleanestDate: string | null;
}

export interface BestWindow {
  durationHours: number;
  start: string;
  end: string;
  cleanPercentage: number;
  /** Mean clean share of every usable forecast interval, the baseline for comparison. */
  forecastAveragePercentage: number;
  windowsEvaluated: number;
  coverage: Coverage;
  intervals: CleanInterval[];
  timeZone: string;
}
