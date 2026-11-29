import type { Reservation } from '@clearcharge/shared';
import type { Translate } from '@/i18n';
import { toLondonInputs } from '@/lib/time';
import { displayStatus } from './reservation-status';

const csvCell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;

const londonDateTime = (iso: string) => {
  const { date, time } = toLondonInputs(iso);
  return `${date} ${time}`;
};

export function toCsv(reservations: Reservation[], now: Date, t: Translate): string {
  const header = [
    t('csv.station'),
    t('csv.location'),
    t('csv.start'),
    t('csv.end'),
    t('csv.duration'),
    t('csv.status'),
  ];
  const rows = reservations.map((reservation) => [
    `${reservation.station.code} ${reservation.station.name}`,
    reservation.station.location,
    londonDateTime(reservation.startTime),
    londonDateTime(reservation.endTime),
    reservation.durationHours,
    t(`reservations.status${displayStatus(reservation, now)}` as const),
  ]);
  // The byte order mark makes Excel read Polish letters correctly.
  return `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
}

const icsDate = (iso: string) => iso.replace(/[-:]|\.\d{3}/g, '');
const icsText = (text: string) => text.replace(/[\\;,]/g, (char) => `\\${char}`);

export function toIcs(reservations: Reservation[], now: Date): string {
  const events = reservations.flatMap(({ id, station, startTime, endTime }) => [
    'BEGIN:VEVENT',
    `UID:${id}@clearcharge`,
    `DTSTAMP:${icsDate(now.toISOString())}`,
    `DTSTART:${icsDate(startTime)}`,
    `DTEND:${icsDate(endTime)}`,
    `SUMMARY:${icsText(`EV: ${station.name}`)}`,
    `LOCATION:${icsText(station.location)}`,
    'END:VEVENT',
  ]);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ClearCharge//EN',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadFile(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
