import { type DailyMix, ENERGY_SOURCES, type EnergySource } from '@clearcharge/shared';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLocale } from '@/i18n';
import { sourceColor } from './energy-colors';

type Row = { day: string } & Partial<Record<EnergySource, number>>;

export function MixComparisonChart({ days }: { days: DailyMix[] }) {
  const { t, formatPercent } = useLocale();
  const rows: Row[] = days.map(({ label, sources }) => ({
    day: t(`days.${label}` as const),
    ...Object.fromEntries(sources.map(({ source, percentage }) => [source, percentage])),
  }));

  return (
    <div className="h-56" role="img" aria-label={t('energy.comparison')}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 12 }} barSize={30}>
          <XAxis
            type="number"
            domain={[0, 100]}
            allowDataOverflow
            tickFormatter={formatPercent}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="day"
            width={92}
            tick={{ fill: 'var(--foreground)', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            shared={false}
            cursor={{ fill: 'transparent' }}
            content={({ active, payload }) => {
              const item = payload?.[0];
              if (!active || !item) return null;
              const source = item.dataKey as EnergySource;
              return (
                <div className="bg-card rounded-lg border px-3 py-2 text-sm shadow-md">
                  <span className="font-semibold">{formatPercent(Number(item.value))}</span>{' '}
                  {t(`sources.${source}` as const)}
                </div>
              );
            }}
          />
          {ENERGY_SOURCES.map((source) => (
            <Bar
              key={source}
              dataKey={source}
              stackId="mix"
              fill={sourceColor(source)}
              stroke="var(--card)"
              strokeWidth={2}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
