import type { SourceShare } from '@clearcharge/shared';
import { useLocale } from '@/i18n';
import { sourceColor } from './energy-colors';

/** The whole mix of one period as a single bar with its legend. */
export function MixBar({ sources }: { sources: SourceShare[] }) {
  const { t, formatPercent } = useLocale();
  const visible = sources.filter(({ percentage }) => percentage > 0);

  return (
    <div>
      <div className="flex h-5 gap-0.5 overflow-hidden rounded-md" aria-hidden>
        {visible.map(({ source, percentage }) => (
          <div
            key={source}
            title={`${t(`sources.${source}` as const)}: ${formatPercent(percentage)}`}
            style={{ flexGrow: percentage, background: sourceColor(source) }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
        {visible.map(({ source, percentage }) => (
          <li key={source} className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ background: sourceColor(source) }}
              aria-hidden
            />
            {t(`sources.${source}` as const)}
            <span className="text-muted-foreground tabular-nums">{formatPercent(percentage)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
