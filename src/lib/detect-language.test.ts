import { describe, expect, it } from 'vitest';
import { detectLanguage } from './detect-language';

describe('detectLanguage', () => {
  it.each([
    ['es', 'es'],
    ['es-CO', 'es'],
    ['es-419', 'es'],
    ['en', 'en'],
    ['en-US', 'en'],
    ['EN-gb', 'en'],
    ['fr-FR', 'es'],
    ['pt-BR', 'es'],
    ['', 'es'],
    [undefined, 'es'],
  ])('%s → %s', (locale, expected) => {
    expect(detectLanguage(locale)).toBe(expected);
  });
});
