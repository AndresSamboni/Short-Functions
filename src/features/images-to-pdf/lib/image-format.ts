import type { AcceptedFormat } from '@/lib/file-validation';

/** Formats accepted by Images to PDF (spec 002, FR-003). Also used by the tool registry. */
export const IMAGE_FORMATS: readonly AcceptedFormat[] = [
  { mime: 'image/png', extensions: ['.png'], format: 'png' },
  { mime: 'image/jpeg', extensions: ['.jpg', '.jpeg'], format: 'jpeg' },
  { mime: 'image/webp', extensions: ['.webp'], format: 'webp' },
];
