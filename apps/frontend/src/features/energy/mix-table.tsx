import {
  CLEAN_SOURCES,
  type DailyMix,
  type EnergySource,
  NON_CLEAN_SOURCES,
} from '@clearcharge/shared';
import { Leaf } from 'lucide-react';
import { useLocale } from '@/i18n';
import { sourceColor } from './energy-colors';

const GROUPS = [
  { key: 'clean', sources: CLEAN_SOURCES },
  { key: 'nonClean', sources: NON_CLEAN_SOURCES },
] as const;

export function MixTable({ days }: { days: DailyMix[] }) {
  const { t, formatPercent } = useLocale();

  const shareOf = (day: DailyMix, source: EnergySource) => {
    const share = day.sources.find((item) => item.source === source);
    return share ? formatPercent(share.percentage) : '–';
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{t('energy.table')}</caption>
        <thead>
          <tr className="border-b text-left">
            <th scope="col" className="py-2 font-medium">
              {t('energy.source')}
            </th>
            {days.map(({ label }) => (
              <th key={label} scope="col" className="py-2 pl-3 text-right font-medium">
                {t(`days.${label}` as const)}
              </th>
            ))}
          </tr>
        </thead>
        {GROUPS.map(({ key, sources }) => (
          <tbody key={key}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={days.length + 1}
                className="text-muted-foreground pt-4 pb-1 text-left text-xs font-medium"
              >
                <span className="flex items-center gap-1.5">
                  {key === 'clean' && <Leaf className="text-primary size-3.5" aria-hidden />}
                  {t(`common.${key}` as const)}
                </span>
              </th>
            </tr>
            {sources.map((source) => (
              <tr key={source} className="border-b">
                <th scope="row" className="py-2 text-left font-normal">
                  <span className="flex items-center gap-2">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ background: sourceColor(source) }}
                      aria-hidden
                    />
                    {t(`sources.${source}` as const)}
                  </span>
                </th>
                {days.map((day) => (
                  <td key={day.label} className="py-2 pl-3 text-right tabular-nums">
                    {shareOf(day, source)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
        <tfoot>
          <tr className="font-semibold">
            <th scope="row" className="py-3 text-left">
              {t('energy.total')}
            </th>
            {days.map(({ label, cleanPercentage }) => (
              <td key={label} className="py-3 pl-3 text-right tabular-nums">
                {cleanPercentage === null ? '–' : formatPercent(cleanPercentage)}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
