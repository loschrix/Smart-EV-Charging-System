import type { CleanInterval } from '@clearcharge/shared';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLocale } from '@/i18n';
import { formatDay, formatRange, toLondonInputs } from '@/lib/time';

interface CleanTimelineProps {
  intervals: CleanInterval[];
  highlight?: { start: string; end: string };
}

interface Point {
  time: number;
  to: string | null;
  clean: number | null;
}

/** Each run of data is drawn to its very end and then broken, so a gap stays visible. */
function toPoints(intervals: CleanInterval[]): Point[] {
  return intervals.flatMap((interval, index) => {
    const next = intervals[index + 1];
    const point: Point = {
      time: Date.parse(interval.from),
      to: interval.to,
      clean: interval.cleanPercentage,
    };
    if (next?.from === interval.to) return [point];
    const end = { time: Date.parse(interval.to), to: null };
    return [point, { ...end, clean: interval.cleanPercentage }, { ...end, clean: null }];
  });
}

const isMidnight = (time: number) => toLondonInputs(new Date(time).toISOString()).time === '00:00';

export function CleanTimeline({ intervals, highlight }: CleanTimelineProps) {
  const { t, locale, formatPercent } = useLocale();
  const points = toPoints(intervals);
  const midnights = points.map(({ time }) => time).filter(isMidnight);

  return (
    <div className="h-64" role="img" aria-label={t('energy.timeline')}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 12, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="time"
            type="number"
            domain={['dataMin', 'dataMax']}
            ticks={midnights}
            tickFormatter={(time: number) => formatDay(new Date(time).toISOString(), locale)}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={formatPercent}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ stroke: 'var(--muted-foreground)' }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as Point | undefined;
              if (!active || !point || point.to === null || point.clean === null) return null;
              return (
                <div className="bg-card rounded-lg border px-3 py-2 text-sm shadow-md">
                  <p className="text-muted-foreground">
                    {formatRange(new Date(point.time).toISOString(), point.to, locale)}
                  </p>
                  <p className="font-semibold">
                    {formatPercent(point.clean)} · {t('common.clean')}
                  </p>
                </div>
              );
            }}
          />
          {midnights.map((time) => (
            <ReferenceLine key={time} x={time} stroke="var(--border)" />
          ))}
          {highlight && (
            <ReferenceArea
              x1={Date.parse(highlight.start)}
              x2={Date.parse(highlight.end)}
              fill="var(--primary)"
              fillOpacity={0.22}
              stroke="var(--primary)"
              ifOverflow="hidden"
            />
          )}
          <Area
            dataKey="clean"
            type="stepAfter"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="var(--primary)"
            fillOpacity={0.1}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
