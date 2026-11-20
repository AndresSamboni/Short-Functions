import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
  type RenderTask,
} from 'pdfjs-dist';
import PdfJsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker';

/** Thin pdf.js wrapper used by `PdfPreview` (research R4). Mocked in component tests. */
export interface RenderablePdf {
  pageCount: number;
  /** Size of a page at scale 1, in CSS pixels. */
  pageSize(pageNumber: number): Promise<{ width: number; height: number }>;
  /** Renders a page into `canvas` so that it is `cssWidth` CSS pixels wide. */
  renderPage(pageNumber: number, canvas: HTMLCanvasElement, cssWidth: number): Promise<void>;
  destroy(): void;
}

let workerReady = false;

/** The bundled pdf.js worker is created once and shared (no network, constitution II). */
function ensureWorker(): void {
  if (workerReady) return;
  GlobalWorkerOptions.workerPort = new PdfJsWorker();
  workerReady = true;
}

export async function loadPdf(data: Uint8Array): Promise<RenderablePdf> {
  ensureWorker();
  // pdf.js transfers (detaches) the buffer it receives: always pass a copy.
  const task = getDocument({ data: data.slice(), useWasm: false });
  const document: PDFDocumentProxy = await task.promise;
  // pdf.js refuses concurrent renders on one canvas: a new render cancels the previous one.
  const running = new WeakMap<HTMLCanvasElement, RenderTask>();

  return {
    pageCount: document.numPages,
    async pageSize(pageNumber) {
      const page = await document.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      return { width: viewport.width, height: viewport.height };
    },
    async renderPage(pageNumber, canvas, cssWidth) {
      const page = await document.getPage(pageNumber);
      const base = page.getViewport({ scale: 1 });
      const ratio = window.devicePixelRatio || 1;
      const viewport = page.getViewport({ scale: (cssWidth / base.width) * ratio });
      running.get(canvas)?.cancel();
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const render = page.render({ canvas, viewport });
      running.set(canvas, render);
      try {
        await render.promise;
      } finally {
        if (running.get(canvas) === render) running.delete(canvas);
      }
    },
    destroy() {
      void task.destroy();
    },
  };
}
