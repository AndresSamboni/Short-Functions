export type Theme = 'light' | 'dark';
export type Language = 'es' | 'en';

/** Keep in sync with src/public/theme-init.js. */
export const THEME_STORAGE_KEY = 'sf.theme';
export const LANGUAGE_STORAGE_KEY = 'sf.language';

export const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark';
export const isLanguage = (value: unknown): value is Language => value === 'es' || value === 'en';

function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function read<T>(key: string, guard: (value: unknown) => value is T): T | null {
  try {
    const value = getStorage()?.getItem(key);
    return guard(value) ? value : null;
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    getStorage()?.setItem(key, value);
  } catch {
    // Storage unavailable (quota, privacy settings): the choice is kept for this session only.
  }
}

export const readTheme = (): Theme | null => read(THEME_STORAGE_KEY, isTheme);
export const writeTheme = (theme: Theme): void => write(THEME_STORAGE_KEY, theme);
export const readLanguage = (): Language | null => read(LANGUAGE_STORAGE_KEY, isLanguage);
export const writeLanguage = (language: Language): void => write(LANGUAGE_STORAGE_KEY, language);
