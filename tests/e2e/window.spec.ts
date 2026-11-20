import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import electronPath from 'electron';
import { createProfileDir, launchApp, PROJECT_ROOT, type LaunchedApp } from './helpers/launch';

let launched: LaunchedApp | undefined;

test.afterEach(async () => {
  await launched?.close();
  launched = undefined;
});

const windowState = (app: LaunchedApp['app']) =>
  app.evaluate(({ BrowserWindow }) => {
    const [win] = BrowserWindow.getAllWindows();
    if (!win) throw new Error('No window');
    return {
      bounds: win.getBounds(),
      isMaximized: win.isMaximized(),
      isMinimized: win.isMinimized(),
      count: BrowserWindow.getAllWindows().length,
    };
  });

test('uses a frameless window without a native menu', async () => {
  launched = await launchApp({ locale: 'en-US' });
  const info = await launched.app.evaluate(({ Menu }) => ({ menu: Menu.getApplicationMenu() }));
  expect(info.menu).toBeNull();
  await expect(
    launched.window.getByRole('link', { name: 'Short Functions: go to home' }),
  ).toBeVisible();
  await expect(launched.window.getByRole('button', { name: 'Close' })).toBeVisible();
});

test('maximize, restore and minimize from the custom controls', async () => {
  launched = await launchApp({ locale: 'en-US' });
  const { app, window } = launched;

  await window.getByRole('button', { name: 'Maximize' }).click();
  await expect.poll(async () => (await windowState(app)).isMaximized).toBe(true);
  await expect(window.getByRole('button', { name: 'Restore' })).toBeVisible();

  await window.getByRole('button', { name: 'Restore' }).click();
  await expect.poll(async () => (await windowState(app)).isMaximized).toBe(false);

  // Maximized from outside the app (OS shortcut / snap): the button must follow.
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.maximize());
  await expect(window.getByRole('button', { name: 'Restore' })).toBeVisible();
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.unmaximize());
  await expect(window.getByRole('button', { name: 'Maximize' })).toBeVisible();

  await window.getByRole('button', { name: 'Minimize' }).click();
  await expect.poll(async () => (await windowState(app)).isMinimized).toBe(true);
});

test('enforces the minimum window size', async () => {
  launched = await launchApp();
  await launched.app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0]?.setSize(500, 300),
  );
  const { bounds } = await windowState(launched.app);
  expect(bounds.width).toBeGreaterThanOrEqual(960);
  expect(bounds.height).toBeGreaterThanOrEqual(640);
});

test('close button exits the application', async () => {
  launched = await launchApp({ locale: 'en-US' });
  const closed = launched.app.waitForEvent('close');
  await launched.window.getByRole('button', { name: 'Close' }).click();
  await closed;
});

test('restores size, position and maximized state after a restart', async () => {
  const profile = createProfileDir();
  try {
    launched = await launchApp({ userDataDir: profile });
    const target = { x: 120, y: 90, width: 1010, height: 700 };
    await launched.app.evaluate(({ BrowserWindow }, bounds) => {
      BrowserWindow.getAllWindows()[0]?.setBounds(bounds);
    }, target);
    await launched.close({ keepProfile: true });

    launched = await launchApp({ userDataDir: profile });
    await expect.poll(async () => (await windowState(launched!.app)).bounds).toEqual(target);

    await launched.app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0]?.maximize(),
    );
    await expect.poll(async () => (await windowState(launched!.app)).isMaximized).toBe(true);
    await launched.close({ keepProfile: true });

    launched = await launchApp({ userDataDir: profile });
    await expect.poll(async () => (await windowState(launched!.app)).isMaximized).toBe(true);
    await launched.app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0]?.unmaximize(),
    );
    await expect.poll(async () => (await windowState(launched!.app)).bounds).toEqual(target);
  } finally {
    await launched?.close({ keepProfile: true });
    launched = undefined;
    rmSync(profile, { recursive: true, force: true });
  }
});

test('a second launch focuses the existing window instead of opening another', async () => {
  launched = await launchApp();
  await launched.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.minimize());
  await expect.poll(async () => (await windowState(launched!.app)).isMinimized).toBe(true);

  const second = spawn(
    electronPath as unknown as string,
    [PROJECT_ROOT, `--user-data-dir=${launched.userDataDir}`],
    { stdio: 'ignore' },
  );
  const exitCode = await new Promise<number | null>((resolve) => second.on('exit', resolve));
  expect(exitCode).toBe(0);

  await expect.poll(async () => (await windowState(launched!.app)).isMinimized).toBe(false);
  expect((await windowState(launched.app)).count).toBe(1);
});
