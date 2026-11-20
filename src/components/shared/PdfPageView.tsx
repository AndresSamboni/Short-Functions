import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RenderablePdf } from '@/lib/pdf-render';

interface PdfPageViewProps {
  pdf: RenderablePdf;
  pageNumber: number;
  width: number;
}

/** One preview page, rendered only when it scrolls into view (keeps large PDFs fast). */
export function PdfPageView({ pdf, pageNumber, width }: PdfPageViewProps) {
  const { t } = useTranslation('files');
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  // Without IntersectionObserver (tests), render every page immediately.
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    let active = true;
    void pdf.pageSize(pageNumber).then((size) => {
      if (active) setRatio(size.height / size.width);
    });
    return () => {
      active = false;
    };
  }, [pdf, pageNumber]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!visible || !canvas || width <= 0) return;
    void pdf.renderPage(pageNumber, canvas, width).catch(() => undefined);
  }, [pdf, pageNumber, visible, width]);

  const label = t('preview.page', { page: pageNumber, total: pdf.pageCount });

  return (
    <figure ref={containerRef} className="flex flex-col items-center gap-2" data-page={pageNumber}>
      <div
        className="w-full overflow-hidden rounded-md bg-white shadow-md ring-1 ring-border"
        style={{ aspectRatio: ratio ? `1 / ${ratio}` : '1 / 1.414' }}
      >
        <canvas ref={canvasRef} aria-hidden="true" className="block size-full" />
      </div>
      <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  );
}
