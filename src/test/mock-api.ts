import { vi } from 'vitest';
import type { ShortFunctionsApi } from '../../electron/preload/api';

export type MockApi = ShortFunctionsApi & {
  /** Simulates a maximize/unmaximize notification from the main process. */
  emitMaximizedChange(isMaximized: boolean): void;
};

export function createMockApi(version = '1.2.3'): MockApi {
  const listeners = new Set<(isMaximized: boolean) => void>();
  let maximized = false;
  return {
    app: { getVersion: vi.fn().mockResolvedValue(version) },
    window: {
      minimize: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
      isMaximized: vi.fn(() => Promise.resolve(maximized)),
      toggleMaximize: vi.fn(() => {
        maximized = !maximized;
        return Promise.resolve(maximized);
      }),
      onMaximizedChange: vi.fn((callback: (isMaximized: boolean) => void) => {
        listeners.add(callback);
        return () => listeners.delete(callback);
      }),
    },
    files: {
      savePdf: vi.fn().mockResolvedValue({ status: 'saved', fileName: 'document.pdf' }),
    },
    emitMaximizedChange(isMaximized) {
      maximized = isMaximized;
      listeners.forEach((listener) => listener(isMaximized));
    },
  };
}

export function installMockApi(version?: string): MockApi {
  const api = createMockApi(version);
  window.shortFunctions = api;
  return api;
}
