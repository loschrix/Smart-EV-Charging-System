import type { CleanInterval, DailyMix } from '@clearcharge/shared';
import { useState } from 'react';
import { useLocale } from '@/i18n';
import { formatTime, halfHoursOfDay } from '@/lib/time';
import { cleanColor, cleanScale } from './energy-colors';

/** One day as a ribbon of half hours: the darker, the cleaner (lighter in dark mode). */
export function HeatStrip({ day }: { day: DailyMix }) {
  const { t, formatPercent } = useLocale();
  const [hovered, setHovered] = useState<CleanInterval | 'missing' | null>(null);

  const byStart = new Map(day.intervals.map((interval) => [Date.parse(interval.from), interval]));
  const shares = day.intervals.map(({ cleanPercentage }) => cleanPercentage);
  const label =
    shares.length === 0
      ? t('energy.noData')
      : t('energy.stripLabel', {
          min: formatPercent(Math.min(...shares)),
          max: formatPercent(Math.max(...shares)),
        });

  const readout = () => {
    if (hovered === null) return t('energy.stripHint');
    if (hovered === 'missing') return t('energy.missing');
    return `${formatTime(hovered.from)}–${formatTime(hovered.to)}: ${formatPercent(hovered.cleanPercentage)}`;
  };

  return (
    <div onPointerLeave={() => setHovered(null)}>
      <div role="img" aria-label={label} className="flex h-9 overflow-hidden rounded-md">
        {halfHoursOfDay(day.date).map((start) => {
          const interval = byStart.get(start);
          return (
            <div
              key={start}
              className={interval ? 'flex-1' : 'no-data flex-1'}
              style={interval && { background: cleanColor(interval.cleanPercentage) }}
              onPointerEnter={() => setHovered(interval ?? 'missing')}
            />
          );
        })}
      </div>
      <div className="text-muted-foreground mt-1 flex justify-between text-xs" aria-hidden>
        <span>00:00</span>
        <span className="tabular-nums">{readout()}</span>
        <span>24:00</span>
      </div>
    </div>
  );
}

export function HeatScale() {
  const { t } = useLocale();
  return (
    <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <span>{t('energy.scale')}</span>
      {cleanScale.map(({ label, color }) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm" style={{ background: color }} />
          {label}
        </span>
      ))}
      <span className="flex items-center gap-1.5">
        <span className="no-data size-3 rounded-sm border" />
        {t('energy.missing')}
      </span>
    </div>
  );
}
