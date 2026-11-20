import type { AcceptedFileType } from '@/types/tool';
import { detectFileFormat, SIGNATURE_LENGTH, type FileFormat } from './file-signature';

/** An accepted type plus the content format that must match it. */
export interface AcceptedFormat extends AcceptedFileType {
  format: FileFormat;
}

export type RejectionReason = 'unsupported' | 'empty';

export interface FileRejection {
  name: string;
  reason: RejectionReason;
}

export type ValidationResult =
  { ok: true; file: File; format: FileFormat } | { ok: false; file: File; reason: RejectionReason };

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot).toLowerCase();
}

async function readSignature(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, SIGNATURE_LENGTH).arrayBuffer());
}

/**
 * Validates one file by extension (case-insensitive), declared MIME type (an empty type is not a
 * contradiction) and actual content. The detected content format is returned for processing.
 */
export async function validateFile(
  file: File,
  accepted: readonly AcceptedFormat[],
): Promise<ValidationResult> {
  if (file.size === 0) return { ok: false, file, reason: 'empty' };

  const extension = extensionOf(file.name);
  const extensionOk = accepted.some((type) => type.extensions.includes(extension));
  const mimeOk = file.type === '' || accepted.some((type) => type.mime === file.type);
  if (!extensionOk || !mimeOk) return { ok: false, file, reason: 'unsupported' };

  let format: FileFormat | null;
  try {
    format = detectFileFormat(await readSignature(file));
  } catch {
    // Unreadable entries (e.g. a folder dropped from the Explorer) cannot be images.
    return { ok: false, file, reason: 'unsupported' };
  }
  if (!format || !accepted.some((type) => type.format === format)) {
    return { ok: false, file, reason: 'unsupported' };
  }
  return { ok: true, file, format };
}

/** Validates files sequentially, preserving their order. */
export async function validateFiles(
  files: readonly File[],
  accepted: readonly AcceptedFormat[],
): Promise<ValidationResult[]> {
  const results: ValidationResult[] = [];
  for (const file of files) results.push(await validateFile(file, accepted));
  return results;
}

/** Value for `<input type="file" accept>`: extensions and MIME types. */
export function acceptAttribute(accepted: readonly AcceptedFileType[]): string {
  return [
    ...accepted.flatMap((type) => type.extensions),
    ...accepted.map((type) => type.mime),
  ].join(',');
}
