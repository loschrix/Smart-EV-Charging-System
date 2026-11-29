import { describe, expect, it } from 'vitest';
import {
  formatRange,
  halfHoursOfDay,
  londonInputsToIso,
  nextHalfHour,
  toLondonInputs,
} from './time';

describe('London time', () => {
  it('converts form inputs in winter and summer', () => {
    expect(londonInputsToIso('2026-12-01', '10:00')).toBe('2026-12-01T10:00:00.000Z');
    expect(londonInputsToIso('2026-07-01', '10:00')).toBe('2026-07-01T09:00:00.000Z');
    expect(toLondonInputs('2026-07-01T23:30:00.000Z')).toEqual({
      date: '2026-07-02',
      time: '00:30',
    });
  });

  it('refuses a time that does not exist', () => {
    expect(londonInputsToIso('2026-03-29', '01:30')).toBeNull();
  });

  it('knows days of 23, 24 and 25 hours', () => {
    expect(halfHoursOfDay('2026-03-29')).toHaveLength(46);
    expect(halfHoursOfDay('2026-07-01')).toHaveLength(48);
    expect(halfHoursOfDay('2026-10-25')).toHaveLength(50);
  });

  it('names the end day only when it differs', () => {
    expect(formatRange('2026-12-01T10:00:00Z', '2026-12-01T12:00:00Z', 'en')).toBe(
      'Tue 1 Dec, 10:00 – 12:00',
    );
    expect(formatRange('2026-12-01T23:00:00Z', '2026-12-02T01:00:00Z', 'en')).toBe(
      'Tue 1 Dec, 23:00 – Wed 2 Dec, 01:00',
    );
  });

  it('suggests the next half hour', () => {
    expect(nextHalfHour(new Date('2026-12-01T10:30:00Z'))).toBe('2026-12-01T11:00:00.000Z');
  });
});
