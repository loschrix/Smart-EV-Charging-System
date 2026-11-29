import { ErrorState, LoadingState } from '@/components/states';
import { PageHeader } from '@/components/page-header';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { CleanTimeline } from '@/features/energy/clean-timeline';
import { DayCards } from '@/features/energy/day-cards';
import { HeatScale } from '@/features/energy/heat-strip';
import { MixComparisonChart } from '@/features/energy/mix-comparison-chart';
import { MixTable } from '@/features/energy/mix-table';
import { useLocale } from '@/i18n';
import { useEnergyMix } from '@/lib/queries';

export default function EnergyPage() {
  const { t } = useLocale();
  const { data: mix, error, isPending, refetch } = useEnergyMix();

  return (
    <>
      <PageHeader title={t('energy.title')} subtitle={t('energy.subtitle')} />
      {isPending && <LoadingState className="h-96" />}
      {error && !mix && <ErrorState error={error} onRetry={() => void refetch()} />}
      {mix && (
        <div className="space-y-6">
          <DayCards mix={mix} />
          <HeatScale />
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardTitle>{t('energy.comparison')}</CardTitle>
              <CardDescription>{t('energy.comparisonHint')}</CardDescription>
              <div className="mt-4">
                <MixComparisonChart days={mix.days} />
              </div>
            </Card>
            <Card>
              <CardTitle>{t('energy.timeline')}</CardTitle>
              <CardDescription>{t('energy.timelineHint')}</CardDescription>
              <div className="mt-4">
                <CleanTimeline intervals={mix.days.flatMap(({ intervals }) => intervals)} />
              </div>
            </Card>
          </div>
          <Card>
            <CardTitle className="mb-2">{t('energy.table')}</CardTitle>
            <MixTable days={mix.days} />
          </Card>
        </div>
      )}
    </>
  );
}
