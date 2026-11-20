import {
  concatTransformationMatrix,
  drawObject,
  PDFDocument,
  popGraphicsState,
  pushGraphicsState,
  type PDFImage,
} from 'pdf-lib';
import {
  orientationMatrix,
  readJpegOrientation,
  swapsDimensions,
  type ExifOrientation,
} from './exif-orientation';
import { computePageLayout, type PageOptions } from './page-layout';

export type ImageFormat = 'png' | 'jpeg' | 'webp';

export interface ImageSource {
  id: string;
  name: string;
  format: ImageFormat;
  read(): Promise<Uint8Array>;
}

export interface ImageFailure {
  id: string;
  name: string;
}

export type BuildResult =
  { ok: true; pdf: Uint8Array; pageCount: number } | { ok: false; failures: ImageFailure[] };

export interface BuildDeps {
  /** Lossless WEBP → PNG conversion (browser decoder in the worker, a fake in tests). */
  webpToPng(bytes: Uint8Array): Promise<Uint8Array>;
  onProgress?(done: number, total: number): void;
}

async function embed(
  doc: PDFDocument,
  source: ImageSource,
  deps: BuildDeps,
): Promise<{ image: PDFImage; orientation: ExifOrientation }> {
  const bytes = await source.read();
  switch (source.format) {
    case 'jpeg':
      // Original bytes are stored unchanged (DCTDecode); orientation is applied by the matrix.
      return { image: await doc.embedJpg(bytes), orientation: readJpegOrientation(bytes) };
    case 'png':
      return { image: await doc.embedPng(bytes), orientation: 1 };
    case 'webp':
      return { image: await doc.embedPng(await deps.webpToPng(bytes)), orientation: 1 };
  }
}

/**
 * Builds one PDF with one page per image, in order (FR-026). Images are processed sequentially;
 * every failure is collected and, if any image fails, no PDF is produced (FR-030).
 */
export async function buildImagesPdf(
  sources: readonly ImageSource[],
  options: PageOptions,
  deps: BuildDeps,
): Promise<BuildResult> {
  const doc = await PDFDocument.create();
  const failures: ImageFailure[] = [];

  for (const [index, source] of sources.entries()) {
    try {
      const { image, orientation } = await embed(doc, source, deps);
      const swap = swapsDimensions(orientation);
      const uprightWidth = swap ? image.height : image.width;
      const uprightHeight = swap ? image.width : image.height;
      const layout = computePageLayout(uprightWidth, uprightHeight, options);

      const page = doc.addPage([layout.pageWidth, layout.pageHeight]);
      const name = page.node.newXObject('Image', image.ref);
      page.pushOperators(
        pushGraphicsState(),
        concatTransformationMatrix(
          ...orientationMatrix(orientation, layout.x, layout.y, layout.width, layout.height),
        ),
        drawObject(name),
        popGraphicsState(),
      );
    } catch {
      failures.push({ id: source.id, name: source.name });
    }
    deps.onProgress?.(index + 1, sources.length);
  }

  if (failures.length > 0) return { ok: false, failures };
  const pdf = await doc.save();
  return { ok: true, pdf, pageCount: sources.length };
}
