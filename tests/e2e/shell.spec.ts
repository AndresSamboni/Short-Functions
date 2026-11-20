import { expect, test } from '@playwright/test';
import { launchApp, type LaunchedApp } from './helpers/launch';

let launched: LaunchedApp;

test.afterEach(async () => {
  await launched.close();
});

test('shows the dashboard quickly with the six tools in order', async () => {
  const started = Date.now();
  launched = await launchApp({ locale: 'en-US' });
  const { window } = launched;

  await expect(
    window.getByRole('heading', { level: 1, name: 'Your file tools, all in one place' }),
  ).toBeVisible();
  expect(Date.now() - started).toBeLessThan(10_000); // generous bound; SC-001 is measured packaged

  const cards = window.getByTestId('tool-grid').locator('[data-status]');
  await expect(cards).toHaveCount(6);
  await expect(cards.locator('[data-slot="tool-title"]')).toHaveText([
    'Images to PDF',
    'Merge PDFs',
    'Split PDF',
    'Compress PDF',
    'PDF to images',
    'Rotate & reorder pages',
  ]);
  await expect(window.getByText('Coming soon')).toHaveCount(5);
  await expect(cards.first()).toHaveAttribute('data-status', 'available');
});

test('coming-soon cards do not navigate', async () => {
  launched = await launchApp({ locale: 'en-US' });
  const { window } = launched;
  const card = window.getByRole('button', { name: /^Merge PDFs/ });
  // aria-disabled makes Playwright treat the card as disabled; force the real click.
  await card.click({ force: true });
  await card.press('Enter');
  expect(new URL(window.url()).hash).toMatch(/^#?\/?$/);
});

test('unknown routes show the not-found page with a way home', async () => {
  launched = await launchApp({ locale: 'en-US' });
  const page = launched.window;
  for (const hash of ['#/unknown', '#/tools/merge-pdf']) {
    await page.evaluate((value) => {
      window.location.hash = value;
    }, hash);
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page.getByRole('searchbox', { name: 'Search tools' })).toBeVisible();
});

test('search filters cards and Ctrl+K focuses the field', async () => {
  launched = await launchApp({ locale: 'en-US' });
  const { window } = launched;
  await window.getByRole('heading', { level: 1 }).waitFor();
  await window.keyboard.press('Control+K');
  const search = window.getByRole('searchbox', { name: 'Search tools' });
  await expect(search).toBeFocused();
  await search.fill('merge');
  await expect(window.getByTestId('tool-grid').locator('[data-status]')).toHaveCount(1);
  await search.press('Escape');
  await expect(window.getByTestId('tool-grid').locator('[data-status]')).toHaveCount(6);
});

test('footer shows the application version', async () => {
  launched = await launchApp();
  const version = await launched.app.evaluate(({ app }) => app.getVersion());
  await expect(launched.window.getByTestId('app-footer')).toHaveText(`Short Functions v${version}`);
});
