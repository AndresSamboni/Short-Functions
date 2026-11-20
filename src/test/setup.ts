import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { resetAppVersionCache } from '@/lib/use-app-version';
import { mockPrefersDark } from './media';
import { installMockApi } from './mock-api';

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const isDom = typeof window !== 'undefined';

beforeEach(() => {
  if (!isDom) return;
  mockPrefersDark(false);
  globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
  installMockApi();
});

afterEach(() => {
  if (!isDom) return;
  cleanup();
  window.localStorage.clear();
  document.documentElement.className = '';
  document.documentElement.removeAttribute('style');
  document.documentElement.lang = '';
  resetAppVersionCache();
});
