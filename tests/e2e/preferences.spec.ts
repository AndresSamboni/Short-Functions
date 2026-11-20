import { rmSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { createProfileDir, launchApp, type LaunchedApp } from './helpers/launch';

let launched: LaunchedApp | undefined;

test.afterEach(async () => {
  await launched?.close();
  launched = undefined;
});

const isDark = (app: LaunchedApp) =>
  app.window.evaluate(() => document.documentElement.classList.contains('dark'));

test.describe('theme', () => {
  test('follows the OS on first launch', async () => {
    launched = await launchApp({ colorScheme: 'dark' });
    expect(await isDark(launched)).toBe(true);
    await launched.close();

    launched = await launchApp({ colorScheme: 'light' });
    expect(await isDark(launched)).toBe(false);
  });

  test('the saved choice wins over the OS after a restart, without a flash', async () => {
    const profile = createProfileDir();
    try {
      launched = await launchApp({ userDataDir: profile, colorScheme: 'light', locale: 'en-US' });
      await launched.window.getByRole('switch', { name: 'Dark theme' }).click();
      expect(await isDark(launched)).toBe(true);
      await launched.close({ keepProfile: true });

      launched = await launchApp({ userDataDir: profile, colorScheme: 'light', locale: 'en-US' });
      // theme-init.js runs before the app bundle: the class is present before React mounts.
      const appliedBeforeReact = await launched.window.evaluate(
        () =>
          document.documentElement.classList.contains('dark') &&
          document.querySelector('script[src$="theme-init.js"]') !== null,
      );
      expect(appliedBeforeReact).toBe(true);
      await expect(launched.window.getByRole('switch', { name: 'Dark theme' })).toBeChecked();
    } finally {
      await launched?.close({ keepProfile: true });
      launched = undefined;
      rmSync(profile, { recursive: true, force: true });
    }
  });
});

test.describe('language', () => {
  const heading = (app: LaunchedApp) => app.window.getByRole('heading', { level: 1 });

  test('follows the OS language with Spanish as fallback', async () => {
    launched = await launchApp({ locale: 'en-US' });
    await expect(heading(launched)).toHaveText('Your file tools, all in one place');
    await launched.close();

    launched = await launchApp({ locale: 'es-CO' });
    await expect(heading(launched)).toHaveText('Tus herramientas de archivos, en un solo lugar');
    await launched.close();

    launched = await launchApp({ locale: 'fr-FR' });
    await expect(heading(launched)).toHaveText('Tus herramientas de archivos, en un solo lugar');
    expect(await launched.window.evaluate(() => document.documentElement.lang)).toBe('es');
  });

  test('the toggle persists across restarts', async () => {
    const profile = createProfileDir();
    try {
      launched = await launchApp({ userDataDir: profile, locale: 'es-ES' });
      await launched.window.getByRole('button', { name: /Cambiar a inglés/ }).click();
      await expect(heading(launched)).toHaveText('Your file tools, all in one place');
      await launched.close({ keepProfile: true });

      launched = await launchApp({ userDataDir: profile, locale: 'es-ES' });
      await expect(heading(launched)).toHaveText('Your file tools, all in one place');
      expect(await launched.window.evaluate(() => document.documentElement.lang)).toBe('en');
    } finally {
      await launched?.close({ keepProfile: true });
      launched = undefined;
      rmSync(profile, { recursive: true, force: true });
    }
  });
});
