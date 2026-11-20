import { expect, test } from '@playwright/test';
import { launchApp, type LaunchedApp } from './helpers/launch';

let launched: LaunchedApp;

test.beforeEach(async () => {
  launched = await launchApp();
});

test.afterEach(async () => {
  await launched.close();
});

test('renderer has no access to Node.js APIs', async () => {
  const env = await launched.window.evaluate(() => ({
    require: typeof (globalThis as Record<string, unknown>)['require'],
    process: typeof (globalThis as Record<string, unknown>)['process'],
    bridgeKeys: Object.keys((window as unknown as { shortFunctions: object }).shortFunctions),
  }));
  expect(env.require).toBe('undefined');
  expect(env.process).toBe('undefined');
  expect(env.bridgeKeys).toEqual(['app', 'window', 'files']);
});

test('window.open is denied', async () => {
  const opened = await launched.window.evaluate(() => window.open('https://example.com') === null);
  expect(opened).toBe(true);
  const windowCount = await launched.app.evaluate(
    ({ BrowserWindow }) => BrowserWindow.getAllWindows().length,
  );
  expect(windowCount).toBe(1);
});

test('navigation to external content is blocked', async () => {
  const page = launched.window;
  const before = page.url();
  await page.evaluate(() => {
    window.location.href = 'https://example.com';
  });
  await page.waitForTimeout(500);
  expect(page.url()).toBe(before);
});

test('external network requests are blocked and none are made', async () => {
  const { window, requests } = launched;
  const fetchFailed = await window.evaluate(async () => {
    try {
      await fetch('https://example.com');
      return false;
    } catch {
      return true;
    }
  });
  expect(fetchFailed).toBe(true);

  const external = requests.filter((url) => /^(https?|wss?):/.test(url));
  // The only attempted external request is the explicit fetch above, which was blocked.
  expect(external.every((url) => url.startsWith('https://example.com'))).toBe(true);
});

test('content security policy only allows the app own resources', async () => {
  const csp = await launched.window
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  expect(csp).not.toContain('http:');
});
