import { CloudOff } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { DurationPicker } from '@/features/charging/duration-picker';
import { WindowResult } from '@/features/charging/window-result';
import { useLocale } from '@/i18n';
import { ApiError } from '@/lib/api';
import { useBestWindow } from '@/lib/queries';

export default function ChargingPage() {
  const { t } = useLocale();
  const [duration, setDuration] = useState(3);
  const { data, error, isPending, refetch } = useBestWindow(duration);
  const isInsufficient = error instanceof ApiError && error.code === 'INSUFFICIENT_FORECAST';

  return (
    <>
      <PageHeader title={t('charging.title')} subtitle={t('charging.subtitle')} />
      <div className="space-y-6">
        <Card>
          <DurationPicker value={duration} onChange={setDuration} />
        </Card>
        <div aria-live="polite">
          {isPending && <LoadingState className="h-96" />}
          {isInsufficient && (
            <EmptyState icon={<CloudOff aria-hidden />} title={t('charging.insufficientTitle')}>
              {t('charging.insufficient', { duration })}
            </EmptyState>
          )}
          {error && !isInsufficient && !data && (
            <ErrorState error={error} onRetry={() => void refetch()} />
          )}
          {data && !isInsufficient && <WindowResult window={data} />}
        </div>
      </div>
    </>
  );
}
