import { useTranslation } from 'react-i18next';
import { TriangleAlert, X } from 'lucide-react';
import type { FileRejection } from '@/lib/file-validation';
import { TooltipIconButton } from './TooltipIconButton';

/** Lists every rejected file with its reason (FR-004). Non-blocking and dismissible. */
export function FileRejectionAlert({
  rejections,
  onDismiss,
}: {
  rejections: readonly FileRejection[];
  onDismiss(): void;
}) {
  const { t } = useTranslation('files');
  if (rejections.length === 0) return null;

  return (
    <div
      role="alert"
      className="flex gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm"
    >
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-semibold">{t('rejected.title', { count: rejections.length })}</p>
        <ul className="flex flex-col gap-0.5 text-muted-foreground">
          {rejections.map((rejection, index) => (
            <li key={`${rejection.name}-${index}`} className="break-all">
              {t('rejected.item', {
                name: rejection.name,
                reason: t(`rejected.reasons.${rejection.reason}`),
              })}
            </li>
          ))}
        </ul>
      </div>
      <TooltipIconButton label={t('rejected.dismiss')} onClick={onDismiss} className="-mt-1 -mr-1">
        <X aria-hidden="true" />
      </TooltipIconButton>
    </div>
  );
}
