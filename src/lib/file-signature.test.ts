import { describe, expect, it } from 'vitest';
import { detectFileFormat } from './file-signature';

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (text: string) => new TextEncoder().encode(text);

describe('detectFileFormat', () => {
  it('recognises PNG', () => {
    expect(detectFileFormat(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe('png');
  });

  it('recognises JPEG', () => {
    expect(detectFileFormat(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('jpeg');
  });

  it('recognises WEBP only with both RIFF and WEBP markers', () => {
    expect(detectFileFormat(ascii('RIFF\u0000\u0000\u0000\u0000WEBPVP8 '))).toBe('webp');
    expect(detectFileFormat(ascii('RIFF\u0000\u0000\u0000\u0000WAVEfmt '))).toBeNull();
  });

  it('recognises PDF', () => {
    expect(detectFileFormat(ascii('%PDF-1.7\n'))).toBe('pdf');
  });

  it('returns null for unknown or truncated content', () => {
    expect(detectFileFormat(ascii('GIF89a'))).toBeNull();
    expect(detectFileFormat(ascii('hello world'))).toBeNull();
    expect(detectFileFormat(bytes(0x89, 0x50))).toBeNull();
    expect(detectFileFormat(bytes())).toBeNull();
  });
});
