import type { DailyMix } from '@clearcharge/shared';
import { Leaf, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useLocale } from '@/i18n';
import { formatDay } from '@/lib/time';
import { cn } from '@/lib/utils';
import { HeatStrip } from './heat-strip';

interface DayCardProps {
  day: DailyMix;
  isCleanest: boolean;
  /** Today's share, to compare the other days with. */
  todayPercentage: number | null;
  children?: ReactNode;
}

export function DayCard({ day, isCleanest, todayPercentage, children }: DayCardProps) {
  const { t, locale, formatPercent, formatDelta } = useLocale();
  const { cleanPercentage, coverage } = day;
  const showDelta = day.label !== 'today' && cleanPercentage !== null && todayPercentage !== null;

  return (
    <Card className={cn('flex flex-col gap-4', isCleanest && 'border-primary')}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{t(`days.${day.label}` as const)}</h3>
          <p className="text-muted-foreground text-sm">{formatDay(day.date, locale)}</p>
        </div>
        {isCleanest && (
          <Badge tone="success">
            <Leaf aria-hidden />
            {t('energy.cleanest')}
          </Badge>
        )}
      </div>

      {cleanPercentage === null ? (
        <p className="text-muted-foreground font-display text-2xl">{t('energy.noData')}</p>
      ) : (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-4xl font-bold">{formatPercent(cleanPercentage)}</span>
          <span className="text-muted-foreground text-sm">
            {showDelta
              ? t('energy.versusToday', { value: formatDelta(cleanPercentage - todayPercentage) })
              : t('common.clean').toLowerCase()}
          </span>
        </p>
      )}

      <HeatStrip day={day} />
      {children}

      {!coverage.isComplete && (
        <Badge tone="warning" className="self-start" title={t('energy.partialHint')}>
          <TriangleAlert aria-hidden />
          {t('energy.partial', { available: coverage.available, expected: coverage.expected })}
        </Badge>
      )}
    </Card>
  );
}
