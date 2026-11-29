import { TIME_ZONE } from '@clearcharge/shared';
import { DateTime } from 'luxon';
import { useEffect, useState } from 'react';

const HALF_HOUR_MS = 30 * 60_000;

const inLondon = (iso: string, locale: string) =>
  DateTime.fromISO(iso, { zone: TIME_ZONE }).setLocale(locale);

export const formatTime = (iso: string) => inLondon(iso, 'en').toFormat('HH:mm');

/** "Mon, 30 Nov" for an instant or for a plain GB calendar date. */
export const formatDay = (iso: string, locale: string) =>
  inLondon(iso, locale === 'en' ? 'en-GB' : locale).toLocaleString({
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

export const formatDayTime = (iso: string, locale: string) =>
  `${formatDay(iso, locale)}, ${formatTime(iso)}`;

/** Names the second day only when it differs from the first one. */
export function formatRange(start: string, end: string, locale: string) {
  const sameDay = inLondon(start, locale).hasSame(inLondon(end, locale), 'day');
  return `${formatDayTime(start, locale)} – ${sameDay ? formatTime(end) : formatDayTime(end, locale)}`;
}

/** The starts of all half hours of a GB day: 46 or 50 of them when the clocks change. */
export function halfHoursOfDay(date: string): number[] {
  const start = DateTime.fromISO(date, { zone: TIME_ZONE });
  const count = start.plus({ days: 1 }).diff(start).as('minutes') / 30;
  return Array.from({ length: count }, (_, index) => start.toMillis() + index * HALF_HOUR_MS);
}

export const toLondonInputs = (iso: string) => {
  const value = inLondon(iso, 'en');
  return { date: value.toFormat('yyyy-MM-dd'), time: value.toFormat('HH:mm') };
};

/** Returns null for a time that does not exist because the clocks go forward. */
export function londonInputsToIso(date: string, time: string): string | null {
  const value = DateTime.fromISO(`${date}T${time}`, { zone: TIME_ZONE });
  if (!value.isValid || value.toFormat('HH:mm') !== time) return null;
  return value.toUTC().toISO();
}

export const addHours = (iso: string, hours: number) =>
  new Date(Date.parse(iso) + hours * 3_600_000).toISOString();

export const nextHalfHour = (now: Date) =>
  new Date((Math.floor(now.getTime() / HALF_HOUR_MS) + 1) * HALF_HOUR_MS).toISOString();

/** The current time, refreshed every minute. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
