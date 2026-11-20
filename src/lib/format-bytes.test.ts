import { describe, expect, it } from 'vitest';
import { formatBytes } from './format-bytes';

describe('formatBytes', () => {
  it('formats bytes and larger units', () => {
    expect(formatBytes(0, 'en')).toBe('0 B');
    expect(formatBytes(900, 'en')).toBe('900 B');
    expect(formatBytes(1536, 'en')).toBe('1.5 KB');
    expect(formatBytes(2.4 * 1024 * 1024, 'en')).toBe('2.4 MB');
    expect(formatBytes(150 * 1024 * 1024, 'en')).toBe('150 MB');
  });

  it('uses the locale decimal separator', () => {
    expect(formatBytes(2.4 * 1024 * 1024, 'es')).toBe('2,4 MB');
  });
});
