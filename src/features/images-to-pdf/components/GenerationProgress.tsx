import { useTranslation } from 'react-i18next';
import { LoaderCircle } from 'lucide-react';
import type { Progress } from '../hooks/use-pdf-generation';

/** Progress of the PDF build: accessible progress bar plus "Processing image n of N" (FR-029). */
export function GenerationProgress({ progress }: { progress: Progress }) {
  const { t } = useTranslation('imagesToPdf');
  const current = Math.min(progress.done + 1, progress.total);
  const percent = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100);

  return (
    <div className="flex flex-col gap-2 rounded-2xl border bg-card p-4 shadow-sm">
      <p className="flex items-center gap-2 text-sm font-medium">
        <LoaderCircle
          className="size-4 animate-spin text-primary motion-reduce:animate-none"
          aria-hidden="true"
        />
        {t('progress.status', { current, total: progress.total })}
      </p>
      <div
        role="progressbar"
        aria-label={t('progress.label')}
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.done}
        aria-valuetext={t('progress.status', { current, total: progress.total })}
        className="h-2 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
