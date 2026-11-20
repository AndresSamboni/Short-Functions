import { vi } from 'vitest';

/** jsdom lacks matchMedia; default to a light OS theme. Tests can override it. */
export function mockPrefersDark(dark: boolean): void {
  window.matchMedia = vi.fn((query: string) => ({
    matches: dark && query.includes('dark'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}
