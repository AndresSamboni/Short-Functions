import { describe, expect, it } from 'vitest';
import {
  acceptAttribute,
  validateFile,
  validateFiles,
  type AcceptedFormat,
} from './file-validation';

const IMAGES: AcceptedFormat[] = [
  { mime: 'image/png', extensions: ['.png'], format: 'png' },
  { mime: 'image/jpeg', extensions: ['.jpg', '.jpeg'], format: 'jpeg' },
  { mime: 'image/webp', extensions: ['.webp'], format: 'webp' },
];

const PNG_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const JPEG_BYTES = [0xff, 0xd8, 0xff, 0xe0, 0, 0x10];
const WEBP_BYTES = new TextEncoder().encode('RIFF\u0000\u0000\u0000\u0000WEBPVP8 ');

const file = (name: string, content: ArrayLike<number> | string, type = '') =>
  new File([typeof content === 'string' ? content : new Uint8Array(content)], name, { type });

describe('validateFile', () => {
  it('accepts each supported format and reports the detected format', async () => {
    await expect(
      validateFile(file('a.png', PNG_BYTES, 'image/png'), IMAGES),
    ).resolves.toMatchObject({ ok: true, format: 'png' });
    await expect(
      validateFile(file('b.JPEG', JPEG_BYTES, 'image/jpeg'), IMAGES),
    ).resolves.toMatchObject({ ok: true, format: 'jpeg' });
    await expect(
      validateFile(file('c.webp', WEBP_BYTES, 'image/webp'), IMAGES),
    ).resolves.toMatchObject({ ok: true, format: 'webp' });
  });

  it('accepts an empty declared type when extension and content match', async () => {
    await expect(validateFile(file('a.webp', WEBP_BYTES), IMAGES)).resolves.toMatchObject({
      ok: true,
    });
  });

  it('uses the content format when it differs from the extension', async () => {
    await expect(validateFile(file('photo.png', JPEG_BYTES), IMAGES)).resolves.toMatchObject({
      ok: true,
      format: 'jpeg',
    });
  });

  it('rejects unsupported extensions, MIME types and content', async () => {
    await expect(validateFile(file('a.gif', 'GIF89a', 'image/gif'), IMAGES)).resolves.toMatchObject(
      { ok: false, reason: 'unsupported' },
    );
    await expect(
      validateFile(file('a.png', PNG_BYTES, 'image/gif'), IMAGES),
    ).resolves.toMatchObject({ ok: false, reason: 'unsupported' });
    await expect(
      validateFile(file('fake.png', 'plain text, not an image', 'image/png'), IMAGES),
    ).resolves.toMatchObject({ ok: false, reason: 'unsupported' });
    await expect(validateFile(file('noext', PNG_BYTES), IMAGES)).resolves.toMatchObject({
      ok: false,
      reason: 'unsupported',
    });
  });

  it('rejects a PDF even if renamed, because its format is not accepted', async () => {
    await expect(validateFile(file('doc.png', '%PDF-1.7 ...'), IMAGES)).resolves.toMatchObject({
      ok: false,
      reason: 'unsupported',
    });
  });

  it('rejects empty files', async () => {
    await expect(validateFile(file('empty.png', ''), IMAGES)).resolves.toMatchObject({
      ok: false,
      reason: 'empty',
    });
  });
});

describe('validateFiles', () => {
  it('keeps the input order', async () => {
    const results = await validateFiles(
      [file('1.png', PNG_BYTES), file('2.txt', 'x'), file('3.jpg', JPEG_BYTES)],
      IMAGES,
    );
    expect(results.map((result) => [result.file.name, result.ok])).toEqual([
      ['1.png', true],
      ['2.txt', false],
      ['3.jpg', true],
    ]);
  });
});

describe('acceptAttribute', () => {
  it('lists extensions and MIME types', () => {
    expect(acceptAttribute(IMAGES)).toBe('.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp');
  });
});
