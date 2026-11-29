import { CircleAlert, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLocale } from '@/i18n';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';

export function LoadingState({ className }: { className?: string }) {
  const { t } = useLocale();
  return (
    <div role="status" aria-label={t('common.loading')}>
      <Skeleton className={cn('h-40', className)} />
    </div>
  );
}

export function useErrorMessage() {
  const { t } = useLocale();
  return (error: Error) =>
    t(`errors.${error instanceof ApiError ? error.code : 'INTERNAL_ERROR'}` as const);
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { t } = useLocale();
  const errorMessage = useErrorMessage();
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border p-5">
      <div className="flex gap-3">
        <CircleAlert className="text-destructive mt-0.5 size-5 shrink-0" aria-hidden />
        <div>
          <p className="font-medium">{t('errors.title')}</p>
          <p className="text-muted-foreground text-sm">{errorMessage(error)}</p>
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RotateCw aria-hidden />
        {t('common.retry')}
      </Button>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center">
      <div className="text-muted-foreground [&_svg]:size-7">{icon}</div>
      <p className="font-medium">{title}</p>
      <div className="text-muted-foreground text-sm">{children}</div>
    </div>
  );
}
