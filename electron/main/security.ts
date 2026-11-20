import type { BrowserWindow, Session, WebPreferences } from 'electron';

/** Security baseline for every window (AGENTS.md §4). */
export function secureWebPreferences(preloadPath: string): WebPreferences {
  return {
    preload: preloadPath,
    contextIsolation: true,
    sandbox: true,
    nodeIntegration: false,
    webSecurity: true,
  };
}

/**
 * Returns true when `url` belongs to the application's own content:
 * the packaged renderer (`file://`) or, in development only, the Vite dev server.
 */
export function isAppUrl(url: string, devServerUrl: string | undefined): boolean {
  if (url.startsWith('file://')) return true;
  if (devServerUrl) {
    try {
      return new URL(url).origin === new URL(devServerUrl).origin;
    } catch {
      return false;
    }
  }
  return false;
}

const NETWORK_PROTOCOLS = new Set(['http:', 'https:', 'ws:', 'wss:']);

/**
 * Returns true when a request must be cancelled: any network request that does not
 * target the development server (constitution principle II).
 */
export function shouldBlockRequest(url: string, devServerUrl: string | undefined): boolean {
  let protocol: string;
  try {
    protocol = new URL(url).protocol;
  } catch {
    return true;
  }
  if (!NETWORK_PROTOCOLS.has(protocol)) return false;
  if (!devServerUrl) return true;
  const dev = new URL(devServerUrl);
  const target = new URL(url);
  return target.hostname !== dev.hostname || target.port !== dev.port;
}

/** Applies session-wide protections: no permissions, no external network. */
export function hardenSession(session: Session, devServerUrl: string | undefined): void {
  session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  session.setPermissionCheckHandler(() => false);
  session.webRequest.onBeforeRequest((details, callback) => {
    callback({ cancel: shouldBlockRequest(details.url, devServerUrl) });
  });
}

/** Blocks navigation away from the app and the creation of new windows. */
export function hardenWindow(window: BrowserWindow, devServerUrl: string | undefined): void {
  const contents = window.webContents;
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url, devServerUrl)) event.preventDefault();
  });
  contents.on('will-redirect', (event, url) => {
    if (!isAppUrl(url, devServerUrl)) event.preventDefault();
  });
  contents.on('will-attach-webview', (event) => event.preventDefault());
}
