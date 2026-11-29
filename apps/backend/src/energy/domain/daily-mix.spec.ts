import { intervalAt, intervalsFrom, sharesWithClean } from '../../../test/support/energy-fixtures';
import { buildDailyMix, findCleanestDate } from './daily-mix';
import { gbDay } from './gb-day';
import { cleanPercentageOf } from './generation-interval';

const WINTER_NOON = new Date('2026-11-29T12:00:00Z');

describe('clean energy share', () => {
  it('sums exactly biomass, nuclear, hydro, wind and solar', () => {
    const shares = {
      biomass: 1,
      nuclear: 2,
      hydro: 4,
      wind: 8,
      solar: 16,
      gas: 30,
      coal: 9,
      imports: 20,
      other: 10,
    };
    expect(cleanPercentageOf(shares)).toBe(31);
  });
});

describe('buildDailyMix', () => {
  const day = gbDay(WINTER_NOON, 0);

  it('averages every source over a full day', () => {
    const intervals = intervalsFrom('2026-11-29T00:00Z', [
      ...Array<number>(24).fill(40),
      ...Array<number>(24).fill(80),
    ]);
    const mix = buildDailyMix('today', day, intervals);

    expect(mix.cleanPercentage).toBe(60);
    expect(mix.sources.find(({ source }) => source === 'wind')?.percentage).toBe(60);
    expect(mix.sources.find(({ source }) => source === 'gas')?.percentage).toBe(40);
    expect(mix.coverage).toEqual({ available: 48, expected: 48, isComplete: true });
  });

  it('averages only existing intervals and never treats missing ones as zero', () => {
    const mix = buildDailyMix('today', day, [
      intervalAt('2026-11-29T03:00Z', sharesWithClean(50)),
      intervalAt('2026-11-29T20:00Z', sharesWithClean(70)),
    ]);
    expect(mix.cleanPercentage).toBe(60);
    expect(mix.coverage).toEqual({ available: 2, expected: 48, isComplete: false });
  });

  it('reports null instead of zero when the day has no data', () => {
    const mix = buildDailyMix('today', day, []);
    expect(mix.cleanPercentage).toBeNull();
    expect(mix.sources).toEqual([]);
  });

  it('ignores intervals of the neighbouring days', () => {
    const mix = buildDailyMix('today', day, [
      intervalAt('2026-11-28T23:30Z', sharesWithClean(0)),
      intervalAt('2026-11-29T00:00Z', sharesWithClean(80)),
      intervalAt('2026-11-30T00:00Z', sharesWithClean(0)),
    ]);
    expect(mix.cleanPercentage).toBe(80);
  });

  it('rounds only the result', () => {
    const intervals = intervalsFrom('2026-11-29T00:00Z', [10.1, 10.1, 10.2]);
    expect(buildDailyMix('today', day, intervals).cleanPercentage).toBe(10.13);
  });
});

describe('gbDay', () => {
  it('starts a summer day at 23:00 UTC', () => {
    const day = gbDay(new Date('2026-07-10T23:30:00Z'), 0);
    expect(day.date).toBe('2026-07-11');
    expect(day.start.toISOString()).toBe('2026-07-10T23:00:00.000Z');
  });

  it.each([
    ['2026-03-29T12:00:00Z', 46],
    ['2026-10-25T12:00:00Z', 50],
    ['2026-11-29T12:00:00Z', 48],
  ])('expects the right number of intervals on %s', (now, expected) => {
    expect(buildDailyMix('today', gbDay(new Date(now), 0), []).coverage.expected).toBe(expected);
  });
});

describe('findCleanestDate', () => {
  const fullDay = (clean: number) => Array<number>(48).fill(clean);
  const mixOf = (offset: number, start: string, clean: number[]) =>
    buildDailyMix('today', gbDay(WINTER_NOON, offset), intervalsFrom(start, clean));

  it('returns the day with the highest clean share', () => {
    expect(
      findCleanestDate([
        mixOf(0, '2026-11-29T00:00Z', fullDay(50)),
        mixOf(1, '2026-11-30T00:00Z', fullDay(70)),
      ]),
    ).toBe('2026-11-30');
  });

  it('does not let a few good intervals beat a complete day', () => {
    expect(
      findCleanestDate([
        mixOf(0, '2026-11-29T00:00Z', fullDay(50)),
        mixOf(1, '2026-11-30T00:00Z', [99, 99]),
      ]),
    ).toBe('2026-11-29');
  });

  it('returns null without data', () => {
    expect(findCleanestDate([mixOf(0, '2026-11-29T00:00Z', [])])).toBeNull();
  });
});
