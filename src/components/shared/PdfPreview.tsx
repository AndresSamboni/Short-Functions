import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoaderCircle } from 'lucide-react';
import { loadPdf, type RenderablePdf } from '@/lib/pdf-render';
import { PdfPageView } from './PdfPageView';

type PreviewState =
  { status: 'loading' } | { status: 'ready'; pdf: RenderablePdf } | { status: 'error' };

/**
 * In-app preview of a PDF held in memory; every page can be scrolled to (FR-031).
 * Render it with a new `key` when `data` changes.
 */
export function PdfPreview({ data, label }: { data: Uint8Array; label: string }) {
  const { t } = useTranslation('files');
  const [state, setState] = useState<PreviewState>({ status: 'loading' });
  const scrollRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    let active = true;
    let loaded: RenderablePdf | null = null;
    loadPdf(data).then(
      (pdf) => {
        loaded = pdf;
        if (active) setState({ status: 'ready', pdf });
        else pdf.destroy();
      },
      () => {
        if (active) setState({ status: 'error' });
      },
    );
    return () => {
      active = false;
      loaded?.destroy();
    };
  }, [data]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    // Rounded to 8 px steps so sub-pixel resizes do not trigger new renders.
    const measure = () => setWidth(Math.max(0, Math.floor((element.clientWidth - 48) / 8) * 8));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      aria-label={label}
      className="flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-muted/60"
    >
      <div
        ref={scrollRef}
        // A scrollable region must be reachable with the keyboard (axe scrollable-region-focusable).
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="flex h-[65vh] min-h-80 [scrollbar-gutter:stable] flex-col gap-6 overflow-y-auto p-6 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:ring-inset"
      >
        {state.status === 'loading' && (
          <p role="status" className="m-auto flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            {t('preview.loading')}
          </p>
        )}
        {state.status === 'error' && (
          <p role="alert" className="m-auto text-sm text-destructive">
            {t('preview.error')}
          </p>
        )}
        {state.status === 'ready' &&
          Array.from({ length: state.pdf.pageCount }, (_, index) => (
            <PdfPageView key={index} pdf={state.pdf} pageNumber={index + 1} width={width} />
          ))}
      </div>
    </section>
  );
}
