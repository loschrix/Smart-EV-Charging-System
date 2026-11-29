import { intervalsFrom } from '../../../test/support/energy-fixtures';
import { findBestWindow } from './best-window';

const START = '2026-11-30T00:00Z';

describe('findBestWindow', () => {
  it.each([1, 2, 3, 4, 5, 6])('uses two intervals per hour for %i h', (hours) => {
    const clean = Array<number>(96).fill(20);
    clean.fill(90, 30, 30 + hours * 2);

    const window = findBestWindow(intervalsFrom(START, clean), hours);

    expect(window?.start.toISOString()).toBe('2026-11-30T15:00:00.000Z');
    expect(window && window.end.getTime() - window.start.getTime()).toBe(hours * 3_600_000);
    expect(window?.cleanPercentage).toBeCloseTo(90);
    expect(window?.windowsEvaluated).toBe(96 - hours * 2 + 1);
  });

  it('can start on one day and end on the next', () => {
    const clean = Array<number>(96).fill(20);
    clean.fill(90, 45, 51);

    const window = findBestWindow(intervalsFrom(START, clean), 3);

    expect(window?.start.toISOString()).toBe('2026-11-30T22:30:00.000Z');
    expect(window?.end.toISOString()).toBe('2026-12-01T01:30:00.000Z');
  });

  it('can be the first or the last window', () => {
    const first = findBestWindow(intervalsFrom(START, [90, 90, 10, 10]), 1);
    expect(first?.start.toISOString()).toBe('2026-11-30T00:00:00.000Z');

    const last = findBestWindow(intervalsFrom(START, [10, 10, 90, 90]), 1);
    expect(last?.end.toISOString()).toBe('2026-11-30T02:00:00.000Z');
  });

  it('never spans a gap in the forecast', () => {
    const beforeGap = intervalsFrom(START, [10, 10, 90]);
    const afterGap = intervalsFrom('2026-11-30T02:00Z', [90, 30, 20]);

    const window = findBestWindow([...beforeGap, ...afterGap], 1);

    expect(window?.start.toISOString()).toBe('2026-11-30T02:00:00.000Z');
    expect(window?.cleanPercentage).toBeCloseTo(60);
    expect(window?.windowsEvaluated).toBe(4);
  });

  it('keeps the sums right after a gap', () => {
    const beforeGap = intervalsFrom(START, [100, 100, 100]);
    const afterGap = intervalsFrom('2026-11-30T05:00Z', [10, 20, 30, 40, 50]);

    const window = findBestWindow([...beforeGap, ...afterGap], 2);

    expect(window?.start.toISOString()).toBe('2026-11-30T05:30:00.000Z');
    expect(window?.cleanPercentage).toBeCloseTo(35);
  });

  it('prefers the earliest of equally clean windows', () => {
    const window = findBestWindow(intervalsFrom(START, [33.3, 33.3, 33.3, 33.3, 33.3, 33.3]), 1);
    expect(window?.start.toISOString()).toBe('2026-11-30T00:00:00.000Z');
  });

  it('returns null when the forecast is shorter than the window', () => {
    expect(findBestWindow([], 1)).toBeNull();
    expect(findBestWindow(intervalsFrom(START, [50, 50, 50]), 2)).toBeNull();
  });

  it('returns null when no unbroken stretch is long enough', () => {
    const pieces = [
      ...intervalsFrom(START, [50]),
      ...intervalsFrom('2026-11-30T02:00Z', [50]),
      ...intervalsFrom('2026-11-30T04:00Z', [50]),
    ];
    expect(findBestWindow(pieces, 1)).toBeNull();
  });

  it('matches a brute-force search', () => {
    const clean = Array.from({ length: 90 }, (_, index) => (index * 37 + index * index * 11) % 97);
    for (const hours of [1, 2, 3, 4, 5, 6]) {
      const size = hours * 2;
      const averages = clean
        .slice(0, clean.length - size + 1)
        .map((_, i) => clean.slice(i, i + size).reduce((a, b) => a + b, 0) / size);
      expect(findBestWindow(intervalsFrom(START, clean), hours)?.cleanPercentage).toBeCloseTo(
        Math.max(...averages),
      );
    }
  });
});
