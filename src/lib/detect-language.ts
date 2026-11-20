import type { Language } from './preferences';

export const FALLBACK_LANGUAGE: Language = 'es';

/** Maps an OS/browser locale (e.g. `es-CO`, `en-US`) to a supported language. */
export function detectLanguage(locale: string | null | undefined): Language {
  const normalized = (locale ?? '').trim().toLowerCase();
  if (normalized.startsWith('en')) return 'en';
  if (normalized.startsWith('es')) return 'es';
  return FALLBACK_LANGUAGE;
}
