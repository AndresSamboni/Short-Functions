/** Output file-name helpers shared by every tool that produces a PDF. */

export const MAX_FILE_NAME_LENGTH = 255;

export type FileNameError = 'empty' | 'invalid-chars' | 'reserved' | 'too-long';

const pad = (value: number) => String(value).padStart(2, '0');

/** `<prefix>-YYYYMMDD-HHmm.pdf` in local time, e.g. `images-20261119-1530.pdf`. */
export function timestampedName(prefix: string, date: Date): string {
  const day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `${prefix}-${day}-${time}.pdf`;
}

/** Appends `.pdf` unless the name already ends with it (case-insensitive). */
export function ensurePdfExtension(name: string): string {
  const trimmed = name.trim();
  return /\.pdf$/i.test(trimmed) ? trimmed : `${trimmed}.pdf`;
}

// eslint-disable-next-line no-control-regex -- control characters are invalid in Windows names
const INVALID_CHARS = /[\\/:*?"<>|\u0000-\u001f]/;
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

/** Validates a Windows file name typed by the user. Returns `null` when valid. */
export function validateFileName(name: string): FileNameError | null {
  const trimmed = name.trim();
  if (trimmed === '' || /^\.pdf$/i.test(trimmed)) return 'empty';
  if (INVALID_CHARS.test(trimmed)) return 'invalid-chars';
  if (RESERVED.test(trimmed)) return 'reserved';
  if (ensurePdfExtension(trimmed).length > MAX_FILE_NAME_LENGTH) return 'too-long';
  return null;
}
