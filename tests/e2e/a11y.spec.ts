import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { scanAccessibility } from './helpers/a11y';
import {
  fixture,
  openImagesToPdf,
  pickFiles,
  stubSaveDialog,
  waitForThumbnails,
} from './helpers/files';
import { launchApp, type LaunchedApp } from './helpers/launch';

let launched: LaunchedApp | undefined;

test.afterEach(async () => {
  await launched?.close();
  launched = undefined;
});

async function goTo(page: Page, hash: string) {
  await page.evaluate((value) => {
    window.location.hash = value;
  }, hash);
}

const matrix = [
  { colorScheme: 'light', locale: 'es-ES' },
  { colorScheme: 'dark', locale: 'es-ES' },
  { colorScheme: 'light', locale: 'en-US' },
  { colorScheme: 'dark', locale: 'en-US' },
] as const;

for (const { colorScheme, locale } of matrix) {
  test(`no axe violations (${colorScheme}, ${locale})`, async () => {
    launched = await launchApp({ colorScheme, locale });
    const { window } = launched;
    // Scan settled states: no fade/zoom animations in the middle of a contrast check.
    await window.emulateMedia({ reducedMotion: 'reduce' });
    await window.getByRole('heading', { level: 1 }).waitFor();
    await window.getByTestId('app-footer').getByText(/v\d/).waitFor();

    // Dashboard
    expect(await scanAccessibility(window), 'dashboard').toEqual([]);

    // Empty search state
    await window.getByRole('searchbox').fill('zzzz');
    await window.getByRole('status').filter({ hasText: /0/ }).waitFor({ state: 'attached' });
    expect(await scanAccessibility(window), 'empty search').toEqual([]);
    await window.getByRole('searchbox').fill('');

    // About dialog
    await window.locator('header button[aria-haspopup="dialog"]').click();
    await window.getByRole('dialog').waitFor();
    await window.getByTestId('about-version').getByText(/\d/).waitFor();
    expect(await scanAccessibility(window), 'about dialog').toEqual([]);
    await window.keyboard.press('Escape');
    await window.getByRole('dialog').waitFor({ state: 'detached' });
    // Focus returns to the About button, which shows its tooltip; move the pointer away and
    // dismiss it before scanning.
    await window.mouse.move(400, 500);
    await window.keyboard.press('Escape');
    await window.locator('[data-slot="tooltip-content"]').waitFor({ state: 'detached' });

    // Not-found page
    await goTo(window, '#/unknown');
    await window.locator('main h1').waitFor();
    expect(await scanAccessibility(window), '404').toEqual([]);
  });
}

test('the shell can be used with the keyboard only', async () => {
  launched = await launchApp({ locale: 'en-US' });
  const { window } = launched;
  // Radix ignores Escape while the dialog's opening animation is still running (~200 ms).
  await window.emulateMedia({ reducedMotion: 'reduce' });
  await window.getByRole('heading', { level: 1 }).waitFor();

  const focusedName = () =>
    window.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el?.getAttribute('aria-label') ?? el?.textContent?.trim() ?? '';
    });

  // Tab order starts in the title bar.
  await window.keyboard.press('Tab');
  expect(await focusedName()).toBe('Short Functions: go to home');
  await window.keyboard.press('Tab');
  expect(await focusedName()).toBe('Dark theme');
  await window.keyboard.press('Space');
  expect(await window.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(
    true,
  );
  await window.keyboard.press('Tab');
  expect(await focusedName()).toContain('Switch to Spanish');
  await window.keyboard.press('Tab');
  expect(await focusedName()).toBe('About Short Functions');

  // About dialog via keyboard.
  await window.keyboard.press('Enter');
  await expect(window.getByRole('dialog')).toBeVisible();
  await window.keyboard.press('Escape');
  await expect(window.getByRole('dialog')).toBeHidden();
  expect(await focusedName()).toBe('About Short Functions');

  // Window controls, then the search field and the cards.
  for (const name of ['Minimize', 'Maximize', 'Close']) {
    await window.keyboard.press('Tab');
    expect(await focusedName()).toBe(name);
  }
  await window.keyboard.press('Tab');
  await expect(window.getByRole('searchbox')).toBeFocused();
  await window.keyboard.press('Tab');
  await expect(window.getByRole('link', { name: /^Images to PDF/ })).toBeFocused();

  // Ctrl+K brings focus back to search from anywhere on the dashboard.
  await window.keyboard.press('Control+K');
  await expect(window.getByRole('searchbox')).toBeFocused();
});

for (const { colorScheme, locale } of matrix) {
  test(`images to PDF has no axe violations (${colorScheme}, ${locale})`, async () => {
    launched = await launchApp({ colorScheme, locale });
    const { window } = launched;
    await window.emulateMedia({ reducedMotion: 'reduce' });
    await openImagesToPdf(window);
    expect(await scanAccessibility(window), 'empty tool').toEqual([]);

    await pickFiles(window, [
      fixture('landscape.png'),
      fixture('photo-portrait.jpg'),
      fixture('unsupported.gif'),
    ]);
    await waitForThumbnails(window, 2);
    expect(await scanAccessibility(window), 'list with rejection alert').toEqual([]);

    await window.getByRole('radio').nth(1).click();
    await window.getByRole('radio').last().click();
    await window.getByRole('textbox').first().fill('99');
    expect(await scanAccessibility(window), 'fixed options with error').toEqual([]);
    await window.getByRole('textbox').first().fill('10');

    await window.locator('button[data-action="remove"]').first().focus();
    await window.getByRole('group').getByRole('button').last().click();
    await window.getByRole('dialog').waitFor();
    expect(await scanAccessibility(window), 'clear-all dialog').toEqual([]);
    await window.keyboard.press('Escape');
    await window.getByRole('dialog').waitFor({ state: 'detached' });

    await window.locator('aside button.w-full').click();
    await window.locator('figure[data-page]').first().waitFor();
    expect(await scanAccessibility(window), 'result').toEqual([]);

    // A folder that does not exist makes the write fail and shows the save-error dialog.
    await stubSaveDialog(launched.app, {
      filePath: join(tmpdir(), `short-functions-missing-${Date.now()}`, 'out.pdf'),
    });
    await window.getByRole('button', { name: /Download|Descargar/ }).click();
    await window.getByRole('dialog').waitFor();
    expect(await scanAccessibility(window), 'save error dialog').toEqual([]);
  });
}
