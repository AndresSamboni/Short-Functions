import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CircleCheck } from 'lucide-react';
import { PdfPreview } from '@/components/shared/PdfPreview';
import { SavePdfPanel } from '@/components/shared/SavePdfPanel';
import { Button } from '@/components/ui/button';

export interface GeneratedPdf {
  bytes: Uint8Array;
  pageCount: number;
  suggestedName: string;
}

interface ResultViewProps {
  result: GeneratedPdf;
  onBack(): void;
  onSaved(): void;
}

/** Preview of the generated PDF with file name, Download and Back to list (US3). */
export function ResultView({ result, onBack, onSaved }: ResultViewProps) {
  const { t } = useTranslation(['imagesToPdf', 'files']);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_19rem]">
      <PdfPreview data={result.bytes} label={t('preview.label', { ns: 'files' })} />
      <aside className="flex flex-col gap-5 self-start rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <CircleCheck className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
          <div className="flex flex-col gap-0.5">
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="text-lg font-bold tracking-tight outline-none"
            >
              {t('result.heading')}
            </h2>
            <p className="text-sm text-muted-foreground" data-testid="result-pages">
              {t('result.pages', { count: result.pageCount })}
            </p>
          </div>
        </div>
        <SavePdfPanel data={result.bytes} defaultName={result.suggestedName} onSaved={onSaved} />
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          {t('result.back')}
        </Button>
      </aside>
    </div>
  );
}
