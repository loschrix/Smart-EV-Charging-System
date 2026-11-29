import { describe, expect, it } from 'vitest';
import i18next from '@/i18n';
import { reservation } from '@/test/fixtures';
import { toCsv, toIcs } from './export';

const NOW = new Date('2026-06-01T08:00:00.000Z');
const item = reservation({
  startTime: '2026-06-15T09:30:00.000Z',
  endTime: '2026-06-15T11:30:00.000Z',
});

describe('toCsv', () => {
  it('writes UK times and quotes every value', () => {
    const quoted = { ...item, station: { ...item.station, name: 'The "Hub"' } };
    const [header, row] = toCsv([quoted], NOW, i18next.t).split('\r\n');
    expect(header).toContain('"Start (UK time)"');
    expect(row).toBe(
      '"LDN-01 The ""Hub""","Pancras Road, London","2026-06-15 10:30","2026-06-15 12:30","2","Booked"',
    );
  });
});

describe('toIcs', () => {
  it('writes a valid event in UTC with escaped text', () => {
    const ics = toIcs([item], NOW);
    expect(ics).toContain('DTSTART:20260615T093000Z');
    expect(ics).toContain('DTEND:20260615T113000Z');
    expect(ics).toContain('LOCATION:Pancras Road\\, London');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});
