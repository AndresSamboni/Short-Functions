import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test';

export const PROJECT_ROOT = resolve(__dirname, '../../..');

export interface LaunchOptions {
  /** Reuse a profile (to test persistence across restarts). A fresh one is created otherwise. */
  userDataDir?: string;
  /** OS color scheme emulation. */
  colorScheme?: 'light' | 'dark';
  /** OS locale, e.g. `en-US` (passed to Chromium as `--lang`). */
  locale?: string;
}

export interface LaunchedApp {
  app: ElectronApplication;
  window: Page;
  userDataDir: string;
  /** Every URL requested by the renderer during the session. */
  requests: string[];
  /** Closes the app. Pass `keepProfile` to relaunch later with the same user data. */
  close(options?: { keepProfile?: boolean }): Promise<void>;
}

export function createProfileDir(): string {
  return mkdtempSync(join(tmpdir(), 'short-functions-e2e-'));
}

/** Launches the built application (`out/main/index.js`) with an isolated user-data directory. */
export async function launchApp(options: LaunchOptions = {}): Promise<LaunchedApp> {
  const userDataDir = options.userDataDir ?? createProfileDir();
  const args = [PROJECT_ROOT, `--user-data-dir=${userDataDir}`];
  if (options.locale) args.push(`--lang=${options.locale}`);

  const app = await electron.launch({
    args,
    cwd: PROJECT_ROOT,
    colorScheme: options.colorScheme ?? 'light',
  });
  const window = await app.firstWindow();
  const requests: string[] = [];
  window.on('request', (request) => requests.push(request.url()));
  await window.waitForLoadState('domcontentloaded');

  return {
    app,
    window,
    userDataDir,
    requests,
    async close({ keepProfile = false } = {}) {
      await app.close().catch(() => undefined);
      if (!keepProfile) rmSync(userDataDir, { recursive: true, force: true });
    },
  };
}
