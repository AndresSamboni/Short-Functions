import { basename } from 'node:path';
import type { IpcMainInvokeEvent, SaveDialogOptions, SaveDialogReturnValue } from 'electron';
import {
  IpcChannel,
  type SaveFailureReason,
  type SavePdfRequest,
  type SavePdfResult,
} from '../preload/api';
import { isTrustedSender, UntrustedSenderError } from './ipc';

export class InvalidSaveRequestError extends Error {
  constructor(detail: string) {
    super(`Rejected "${IpcChannel.FileSavePdf}" request: ${detail}.`);
    this.name = 'InvalidSaveRequestError';
  }
}

const MAX_NAME_LENGTH = 255;
// eslint-disable-next-line no-control-regex -- control characters are invalid in Windows names
const INVALID_CHARS = /[\\/:*?"<>|\u0000-\u001f]/;
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
const PDF_HEADER = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

/** Appends `.pdf` unless the name or path already ends with it (case-insensitive). */
export function ensurePdfExtension(name: string): string {
  return /\.pdf$/i.test(name) ? name : `${name}.pdf`;
}

/** Validates the untrusted payload received from the renderer (AGENTS.md §4). */
export function validateSaveRequest(payload: unknown): SavePdfRequest {
  if (typeof payload !== 'object' || payload === null) {
    throw new InvalidSaveRequestError('payload must be an object');
  }
  const { fileName, data } = payload as Record<string, unknown>;

  if (typeof fileName !== 'string') throw new InvalidSaveRequestError('fileName must be a string');
  const name = fileName.trim();
  if (name === '') throw new InvalidSaveRequestError('fileName is empty');
  if (INVALID_CHARS.test(name))
    throw new InvalidSaveRequestError('fileName has invalid characters');
  if (RESERVED.test(name)) throw new InvalidSaveRequestError('fileName is a reserved name');
  const withExtension = ensurePdfExtension(name);
  if (withExtension.length > MAX_NAME_LENGTH) {
    throw new InvalidSaveRequestError('fileName is too long');
  }

  if (!(data instanceof Uint8Array) || data.length < PDF_HEADER.length) {
    throw new InvalidSaveRequestError('data must be a non-empty Uint8Array');
  }
  if (!PDF_HEADER.every((byte, index) => data[index] === byte)) {
    throw new InvalidSaveRequestError('data is not a PDF document');
  }
  return { fileName: withExtension, data };
}

/** Maps a file-system error to a reason the renderer can translate. */
export function toFailureReason(error: unknown): SaveFailureReason {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === 'EACCES' || code === 'EPERM') return 'permission';
  if (code === 'ENOSPC') return 'disk-full';
  if (code === 'EBUSY') return 'busy';
  return 'unknown';
}

type InvokeEvent = Pick<IpcMainInvokeEvent, 'senderFrame' | 'sender'>;

export interface SavePdfDeps<W> {
  devServerUrl: string | undefined;
  resolveWindow(event: InvokeEvent): W | null;
  showSaveDialog(window: W, options: SaveDialogOptions): Promise<SaveDialogReturnValue>;
  writeFile(path: string, data: Uint8Array): Promise<void>;
}

export function createSavePdfHandler<W>(deps: SavePdfDeps<W>) {
  return async (event: InvokeEvent, payload: unknown): Promise<SavePdfResult> => {
    if (!isTrustedSender(event, deps.devServerUrl)) {
      throw new UntrustedSenderError(IpcChannel.FileSavePdf);
    }
    const window = deps.resolveWindow(event);
    if (!window) throw new UntrustedSenderError(IpcChannel.FileSavePdf);
    const request = validateSaveRequest(payload);

    const choice = await deps.showSaveDialog(window, {
      // A bare file name lets Windows reopen the folder the user chose last time.
      defaultPath: request.fileName,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
      properties: ['showOverwriteConfirmation'],
    });
    if (choice.canceled || !choice.filePath) return { status: 'cancelled' };

    const target = ensurePdfExtension(choice.filePath);
    try {
      await deps.writeFile(target, request.data);
    } catch (error) {
      return { status: 'failed', reason: toFailureReason(error) };
    }
    return { status: 'saved', fileName: basename(target) };
  };
}
