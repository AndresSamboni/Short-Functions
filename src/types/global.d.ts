import type { ShortFunctionsApi } from '../../electron/preload/api';

declare global {
  interface Window {
    shortFunctions: ShortFunctionsApi;
  }
}

export {};
