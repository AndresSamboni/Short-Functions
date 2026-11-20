import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LANGUAGE_STORAGE_KEY,
  readLanguage,
  readTheme,
  THEME_STORAGE_KEY,
  writeLanguage,
  writeTheme,
} from './preferences';

afterEach(() => {
  window.localStorage.clear();
});

describe('preferences', () => {
  it('returns null when nothing is saved', () => {
    expect(readTheme()).toBeNull();
    expect(readLanguage()).toBeNull();
  });

  it('round-trips valid values', () => {
    writeTheme('dark');
    writeLanguage('en');
    expect(readTheme()).toBe('dark');
    expect(readLanguage()).toBe('en');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('ignores invalid stored values', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'purple');
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr');
    expect(readTheme()).toBeNull();
    expect(readLanguage()).toBeNull();
  });

  it('does not throw when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readTheme()).toBeNull();
    expect(() => writeTheme('light')).not.toThrow();
  });
});
