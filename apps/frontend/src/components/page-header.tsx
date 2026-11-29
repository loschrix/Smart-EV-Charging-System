import type { ReactNode } from 'react';
import { useLocale } from '@/i18n';

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="text-muted-foreground mt-2">
          {subtitle} {t('common.ukTime')}.
        </p>
      </div>
      {action}
    </div>
  );
}
