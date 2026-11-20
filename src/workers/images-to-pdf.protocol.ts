import type { ImageFailure, ImageFormat } from '@/features/images-to-pdf/lib/build-images-pdf';
import type { PageOptions } from '@/features/images-to-pdf/lib/page-layout';

/** Messages exchanged with `images-to-pdf.worker.ts` (data-model.md). */
export interface BuildRequest {
  type: 'build';
  images: { id: string; name: string; format: ImageFormat; file: Blob }[];
  options: PageOptions;
}

export type BuildMessage =
  | { type: 'progress'; done: number; total: number }
  | { type: 'done'; pdf: ArrayBuffer; pageCount: number }
  | { type: 'failed'; failures: ImageFailure[] };
