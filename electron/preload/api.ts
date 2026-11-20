/**
 * Typed contract of the bridge exposed to the renderer as `window.shortFunctions`.
 * This is the ONLY way the renderer can reach the main process (AGENTS.md §4).
 * Documented in specs/001-app-shell/contracts/preload-api.md.
 */
export interface ShortFunctionsApi {
  app: {
    /** Resolves to the application version declared in package.json. */
    getVersion(): Promise<string>;
  };
  window: {
    minimize(): Promise<void>;
    /** Maximizes if normal, restores if maximized. Resolves to the new state. */
    toggleMaximize(): Promise<boolean>;
    close(): Promise<void>;
    isMaximized(): Promise<boolean>;
    /** Subscribes to maximize/unmaximize changes. Returns an unsubscribe function. */
    onMaximizedChange(callback: (isMaximized: boolean) => void): () => void;
  };
  files: {
    /**
     * Opens the native "Save as" dialog and writes `data` to the location the user chooses.
     * Contract: specs/002-images-to-pdf/contracts/preload-api.md
     */
    savePdf(request: SavePdfRequest): Promise<SavePdfResult>;
  };
}

export interface SavePdfRequest {
  /** Suggested file name; `.pdf` is enforced by the main process. */
  fileName: string;
  /** Complete PDF document (must start with "%PDF-"). */
  data: Uint8Array;
}

export type SaveFailureReason = 'permission' | 'disk-full' | 'busy' | 'unknown';

export type SavePdfResult =
  | { status: 'saved'; fileName: string }
  | { status: 'cancelled' }
  | { status: 'failed'; reason: SaveFailureReason };

/** IPC channel names shared by preload and main. */
export const IpcChannel = {
  AppGetVersion: 'app:getVersion',
  WindowMinimize: 'window:minimize',
  WindowToggleMaximize: 'window:toggleMaximize',
  WindowClose: 'window:close',
  WindowIsMaximized: 'window:isMaximized',
  WindowMaximizedChanged: 'window:maximizedChanged',
  FileSavePdf: 'file:savePdf',
} as const;

export type IpcChannelName = (typeof IpcChannel)[keyof typeof IpcChannel];
