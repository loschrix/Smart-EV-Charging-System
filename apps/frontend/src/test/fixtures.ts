import {
  type BestWindow,
  type ChargingStation,
  type DailyMix,
  DAY_LABELS,
  ENERGY_SOURCES,
  type EnergyMix,
  isCleanSource,
  type Reservation,
  type SourceShare,
} from '@clearcharge/shared';

const sourcesWith = (wind: number): SourceShare[] =>
  ENERGY_SOURCES.map((source) => ({
    source,
    percentage: source === 'wind' ? wind : source === 'gas' ? 100 - wind : 0,
    isClean: isCleanSource(source),
  }));

const day = (index: number, date: string, clean: number): DailyMix => ({
  date,
  label: DAY_LABELS[index] ?? 'today',
  cleanPercentage: clean,
  sources: sourcesWith(clean),
  coverage: { available: 48, expected: 48, isComplete: true },
  intervals: [
    { from: `${date}T10:00:00.000Z`, to: `${date}T10:30:00.000Z`, cleanPercentage: clean },
  ],
});

export const energyMix: EnergyMix = {
  timeZone: 'Europe/London',
  generatedAt: '2026-11-29T10:10:00.000Z',
  current: {
    from: '2026-11-29T10:00:00.000Z',
    to: '2026-11-29T10:30:00.000Z',
    cleanPercentage: 61.2,
    sources: sourcesWith(61.2),
  },
  days: [
    day(0, '2026-11-29', 50),
    day(1, '2026-11-30', 72.5),
    {
      ...day(2, '2026-12-01', 64),
      coverage: { available: 31, expected: 48, isComplete: false },
    },
  ],
  cleanestDate: '2026-11-30',
};

export const bestWindow = (durationHours: number): BestWindow => ({
  durationHours,
  start: '2026-11-30T22:30:00.000Z',
  end: new Date(Date.parse('2026-11-30T22:30:00.000Z') + durationHours * 3_600_000).toISOString(),
  cleanPercentage: 81.4,
  forecastAveragePercentage: 70.1,
  windowsEvaluated: 74,
  coverage: { available: 79, expected: 96, isComplete: false },
  intervals: [],
  timeZone: 'Europe/London',
});

export const stations: ChargingStation[] = [
  {
    id: '5f0c6f9e-0a3f-4a52-9d0f-0d4f2c1b7a01',
    code: 'LDN-01',
    name: 'Kings Cross Hub',
    location: 'Pancras Road, London',
    description: null,
    powerKw: 50,
    connectorType: 'CCS',
  },
  {
    id: '5f0c6f9e-0a3f-4a52-9d0f-0d4f2c1b7a02',
    code: 'MAN-01',
    name: 'Northern Quarter',
    location: 'Tib Street, Manchester',
    description: null,
    powerKw: 22,
    connectorType: 'Type 2',
  },
];

export function reservation(overrides: Partial<Reservation> = {}): Reservation {
  const start = Math.ceil(Date.now() / 3_600_000) * 3_600_000 + 24 * 3_600_000;
  return {
    id: '0b6c1c5e-6d1d-4f9f-8c55-1c2f0f1d0a01',
    station: {
      id: '5f0c6f9e-0a3f-4a52-9d0f-0d4f2c1b7a01',
      code: 'LDN-01',
      name: 'Kings Cross Hub',
      location: 'Pancras Road, London',
    },
    startTime: new Date(start).toISOString(),
    endTime: new Date(start + 2 * 3_600_000).toISOString(),
    durationHours: 2,
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}
