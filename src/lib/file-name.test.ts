import { describe, expect, it } from 'vitest';
import { ensurePdfExtension, timestampedName, validateFileName } from './file-name';

describe('timestampedName', () => {
  it('formats the local date and time with zero padding', () => {
    expect(timestampedName('images', new Date(2026, 0, 5, 7, 3))).toBe('images-20260105-0703.pdf');
    expect(timestampedName('merged', new Date(2026, 10, 19, 15, 30))).toBe(
      'merged-20261119-1530.pdf',
    );
  });
});

describe('ensurePdfExtension', () => {
  it('adds .pdf when missing and keeps it otherwise', () => {
    expect(ensurePdfExtension('trip')).toBe('trip.pdf');
    expect(ensurePdfExtension('trip.PDF')).toBe('trip.PDF');
    expect(ensurePdfExtension('  trip.pdf  ')).toBe('trip.pdf');
    expect(ensurePdfExtension('trip.png')).toBe('trip.png.pdf');
  });
});

describe('validateFileName', () => {
  it('accepts normal names, with or without extension', () => {
    expect(validateFileName('trip')).toBeNull();
    expect(validateFileName('Viaje a Cali 2026.pdf')).toBeNull();
    expect(validateFileName('año-ñandú')).toBeNull();
  });

  it('rejects empty names', () => {
    expect(validateFileName('')).toBe('empty');
    expect(validateFileName('   ')).toBe('empty');
    expect(validateFileName('.pdf')).toBe('empty');
  });

  it('rejects characters not allowed by Windows', () => {
    for (const char of ['\\', '/', ':', '*', '?', '"', '<', '>', '|', '\u0007']) {
      expect(validateFileName(`a${char}b`), char).toBe('invalid-chars');
    }
  });

  it('rejects reserved device names', () => {
    expect(validateFileName('CON')).toBe('reserved');
    expect(validateFileName('lpt1.pdf')).toBe('reserved');
    expect(validateFileName('console')).toBeNull();
  });

  it('rejects names longer than 255 characters including the extension', () => {
    expect(validateFileName('a'.repeat(251))).toBeNull();
    expect(validateFileName('a'.repeat(252))).toBe('too-long');
  });
});
