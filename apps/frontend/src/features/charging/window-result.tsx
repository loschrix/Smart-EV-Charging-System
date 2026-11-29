import type { BestWindow } from '@clearcharge/shared';
import { ArrowRight, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { CleanTimeline } from '@/features/energy/clean-timeline';
import { useLocale } from '@/i18n';
import { formatDay, formatTime } from '@/lib/time';

function Moment({ label, iso }: { label: string; iso: string }) {
  const { locale } = useLocale();
  return (
    <div>
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="font-display mt-1">
        <span className="block text-4xl font-bold tabular-nums">{formatTime(iso)}</span>
        <span className="text-sm">{formatDay(iso, locale)}</span>
      </dd>
    </div>
  );
}

function Explanation({ window }: { window: BestWindow }) {
  const { t, formatPercent, formatDelta } = useLocale();
  const delta = window.cleanPercentage - window.forecastAveragePercentage;
  const values = {
    windows: window.windowsEvaluated,
    duration: window.durationHours,
    value: formatPercent(window.cleanPercentage),
  };
  return (
    <p className="text-muted-foreground mt-2 text-sm">
      {delta < 0.05
        ? t('charging.explanationFlat', values)
        : t('charging.explanation', {
            ...values,
            delta: formatDelta(delta).replace('+', ''),
            average: formatPercent(window.forecastAveragePercentage),
          })}
    </p>
  );
}

export function WindowResult({ window }: { window: BestWindow }) {
  const { t, formatPercent } = useLocale();
  const { start, end, durationHours, coverage } = window;
  const reserveLink = `/reservations?${new URLSearchParams({ start, duration: String(durationHours) })}`;

  return (
    <div className="space-y-6" data-testid="best-window">
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Card className="border-primary">
          <CardTitle>{t('charging.recommended')}</CardTitle>
          <dl className="mt-5 flex flex-wrap items-start gap-x-8 gap-y-5">
            <Moment label={t('charging.start')} iso={start} />
            <ArrowRight className="text-muted-foreground mt-8 size-6" aria-hidden />
            <Moment label={t('charging.end')} iso={end} />
            <div>
              <dt className="text-muted-foreground text-sm">{t('charging.selectedDuration')}</dt>
              <dd className="font-display mt-1 text-4xl font-bold">
                {t('common.hours', { count: durationHours })}
              </dd>
            </div>
          </dl>
          <p className="mt-6 border-t pt-5">
            <span className="font-display text-primary text-3xl font-bold">
              {formatPercent(window.cleanPercentage)}
            </span>{' '}
            <span className="text-muted-foreground">{t('charging.average')}</span>
          </p>
          <Button asChild className="mt-5">
            <Link to={reserveLink}>{t('charging.reserve')}</Link>
          </Button>
        </Card>
        <Card>
          <CardTitle>{t('charging.why')}</CardTitle>
          <Explanation window={window} />
          {!coverage.isComplete && (
            <Badge tone="warning" className="mt-4 items-start rounded-lg p-3 text-left">
              <TriangleAlert className="mt-0.5 shrink-0" aria-hidden />
              {t('charging.partial', {
                available: coverage.available,
                expected: coverage.expected,
              })}
            </Badge>
          )}
        </Card>
      </div>
      <Card>
        <CardTitle className="mb-4">{t('charging.chart')}</CardTitle>
        <CleanTimeline intervals={window.intervals} highlight={{ start, end }} />
      </Card>
    </div>
  );
}
