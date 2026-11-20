// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { UntrustedSenderError } from './ipc';
import {
  createSavePdfHandler,
  ensurePdfExtension,
  InvalidSaveRequestError,
  toFailureReason,
  validateSaveRequest,
  type SavePdfDeps,
} from './save-file';

type Event = Parameters<ReturnType<typeof createSavePdfHandler>>[0];

const PDF = new TextEncoder().encode('%PDF-1.7\n%%EOF');
const trusted = { senderFrame: { url: 'file:///app/index.html' }, sender: {} } as unknown as Event;
const untrusted = { senderFrame: { url: 'https://evil.example' }, sender: {} } as unknown as Event;

function setup(overrides: Partial<SavePdfDeps<object>> = {}) {
  const deps: SavePdfDeps<object> = {
    devServerUrl: undefined,
    resolveWindow: () => ({}),
    showSaveDialog: vi.fn().mockResolvedValue({ canceled: false, filePath: 'C:\\Docs\\trip.pdf' }),
    writeFile: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  return { deps, handler: createSavePdfHandler(deps) };
}

describe('validateSaveRequest', () => {
  it('accepts a valid request and enforces the extension', () => {
    expect(validateSaveRequest({ fileName: ' trip ', data: PDF })).toEqual({
      fileName: 'trip.pdf',
      data: PDF,
    });
  });

  it.each([
    ['null payload', null],
    ['string payload', 'trip.pdf'],
    ['missing name', { data: PDF }],
    ['empty name', { fileName: '  ', data: PDF }],
    ['path traversal', { fileName: '..\\..\\evil.pdf', data: PDF }],
    ['drive path', { fileName: 'C:evil.pdf', data: PDF }],
    ['reserved name', { fileName: 'CON', data: PDF }],
    ['too long', { fileName: 'a'.repeat(252), data: PDF }],
    ['not bytes', { fileName: 'a', data: [1, 2, 3] }],
    ['not a PDF', { fileName: 'a', data: new TextEncoder().encode('hello world') }],
  ])('rejects %s', (_label, payload) => {
    expect(() => validateSaveRequest(payload)).toThrow(InvalidSaveRequestError);
  });
});

describe('ensurePdfExtension', () => {
  it('appends .pdf only when missing', () => {
    expect(ensurePdfExtension('C:\\a\\b')).toBe('C:\\a\\b.pdf');
    expect(ensurePdfExtension('C:\\a\\b.PDF')).toBe('C:\\a\\b.PDF');
  });
});

describe('toFailureReason', () => {
  it('maps file-system error codes', () => {
    expect(toFailureReason({ code: 'EACCES' })).toBe('permission');
    expect(toFailureReason({ code: 'EPERM' })).toBe('permission');
    expect(toFailureReason({ code: 'ENOSPC' })).toBe('disk-full');
    expect(toFailureReason({ code: 'EBUSY' })).toBe('busy');
    expect(toFailureReason(new Error('x'))).toBe('unknown');
    expect(toFailureReason(null)).toBe('unknown');
  });
});

describe('file:savePdf handler', () => {
  it('opens the dialog with the suggested name and writes the chosen file', async () => {
    const { deps, handler } = setup();
    await expect(handler(trusted, { fileName: 'trip', data: PDF })).resolves.toEqual({
      status: 'saved',
      fileName: 'trip.pdf',
    });
    expect(deps.showSaveDialog).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        defaultPath: 'trip.pdf',
        filters: [{ name: 'PDF', extensions: ['pdf'] }],
      }),
    );
    expect(deps.writeFile).toHaveBeenCalledWith('C:\\Docs\\trip.pdf', PDF);
  });

  it('appends .pdf to a chosen path without extension', async () => {
    const { deps, handler } = setup({
      showSaveDialog: vi.fn().mockResolvedValue({ canceled: false, filePath: 'C:\\Docs\\out' }),
    });
    await expect(handler(trusted, { fileName: 'a', data: PDF })).resolves.toEqual({
      status: 'saved',
      fileName: 'out.pdf',
    });
    expect(deps.writeFile).toHaveBeenCalledWith('C:\\Docs\\out.pdf', PDF);
  });

  it('returns cancelled without writing', async () => {
    const { deps, handler } = setup({
      showSaveDialog: vi.fn().mockResolvedValue({ canceled: true, filePath: '' }),
    });
    await expect(handler(trusted, { fileName: 'a', data: PDF })).resolves.toEqual({
      status: 'cancelled',
    });
    expect(deps.writeFile).not.toHaveBeenCalled();
  });

  it('reports write failures', async () => {
    const { handler } = setup({
      writeFile: vi.fn().mockRejectedValue(Object.assign(new Error('busy'), { code: 'EBUSY' })),
    });
    await expect(handler(trusted, { fileName: 'a', data: PDF })).resolves.toEqual({
      status: 'failed',
      reason: 'busy',
    });
  });

  it('rejects untrusted senders and invalid payloads before opening the dialog', async () => {
    const { deps, handler } = setup();
    await expect(handler(untrusted, { fileName: 'a', data: PDF })).rejects.toThrow(
      UntrustedSenderError,
    );
    await expect(handler(trusted, { fileName: 'a:b', data: PDF })).rejects.toThrow(
      InvalidSaveRequestError,
    );
    expect(deps.showSaveDialog).not.toHaveBeenCalled();
  });
});
