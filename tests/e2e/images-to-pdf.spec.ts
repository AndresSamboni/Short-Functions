import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  cardNames,
  createOutputDir,
  dragWithMouse,
  dropFiles,
  fixture,
  fixturePath,
  openImagesToPdf,
  pickFiles,
  readPdfPageSizes,
  stubSaveDialog,
  waitForThumbnails,
} from './helpers/files';
import { launchApp, type LaunchedApp } from './helpers/launch';

let launched: LaunchedApp;
let outputDir: string;

test.beforeEach(async () => {
  launched = await launchApp({ locale: 'en-US' });
  outputDir = createOutputDir();
  await launched.window.emulateMedia({ reducedMotion: 'reduce' });
  await openImagesToPdf(launched.window);
});

test.afterEach(async () => {
  await launched.close();
  rmSync(outputDir, { recursive: true, force: true });
});

const card = (page: Page, name: string) =>
  page.locator('li[data-item-id]').filter({ has: page.locator(`p[title="${name}"]`) });

async function createPdf(page: Page) {
  await page.getByRole('button', { name: 'Create PDF' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Your PDF is ready' })).toBeFocused();
}

test('converts images loaded by button and by drop, in the chosen order', async () => {
  const { window, app } = launched;

  await pickFiles(window, [fixture('landscape.png'), fixture('photo-portrait.jpg')]);
  await dropFiles(window, [fixture('lossy.webp'), fixture('exif-rotated.jpg')]);
  await waitForThumbnails(window, 4);
  await expect(window.getByTestId('image-count')).toHaveText('4 images');
  await expect(card(window, 'landscape.png')).toContainText('200 × 100 px');
  // EXIF orientation is applied: stored 160 × 80, displayed upright.
  await expect(card(window, 'exif-rotated.jpg')).toContainText('80 × 160 px');

  // Reorder: move the first image one position later.
  await window.getByRole('button', { name: 'Move after: landscape.png' }).click();
  expect(await cardNames(window)).toEqual([
    'photo-portrait.jpg',
    'landscape.png',
    'lossy.webp',
    'exif-rotated.jpg',
  ]);
  await expect(window.getByRole('img', { name: 'Image 1 of 4: photo-portrait.jpg' })).toBeVisible();

  await createPdf(window);
  await expect(window.getByTestId('result-pages')).toHaveText('4 pages');
  await expect(window.locator('figure[data-page]')).toHaveCount(4);
  const nameField = window.getByRole('textbox', { name: 'File name' });
  await expect(nameField).toHaveValue(/^images-\d{8}-\d{4}\.pdf$/);

  await nameField.fill('trip');
  const target = join(outputDir, 'trip.pdf');
  await stubSaveDialog(app, { filePath: target });
  await window.getByRole('button', { name: 'Download' }).click();

  await expect(window.getByText('PDF saved: trip.pdf')).toBeVisible();
  expect(existsSync(target)).toBe(true);
  expect(await readPdfPageSizes(target)).toEqual([
    [100, 150],
    [200, 100],
    [150, 100],
    [80, 160],
  ]);

  // The tool resets to an empty list, ready for a new conversion.
  await expect(window.getByRole('button', { name: 'Select images' })).toBeFocused();
  await expect(window.locator('li[data-item-id]')).toHaveCount(0);
});

test('reorders with the mouse, the keyboard, reverse and sort by name', async () => {
  const { window } = launched;
  await pickFiles(window, [
    fixture('landscape.png', 'img10.png'),
    fixture('photo-portrait.jpg', 'img2.jpg'),
    fixture('lossy.webp', 'img1.webp'),
  ]);
  await waitForThumbnails(window, 3);
  expect(await cardNames(window)).toEqual(['img10.png', 'img2.jpg', 'img1.webp']);

  await window.getByRole('button', { name: 'Sort by name' }).click();
  expect(await cardNames(window)).toEqual(['img1.webp', 'img2.jpg', 'img10.png']);

  await window.getByRole('button', { name: 'Reverse order' }).click();
  expect(await cardNames(window)).toEqual(['img10.png', 'img2.jpg', 'img1.webp']);

  // Mouse: drag the last card onto the first one.
  const handle = (name: string) => card(window, name).locator('[data-action="drag"]');
  await dragWithMouse(window, handle('img1.webp'), handle('img10.png'));
  await expect.poll(() => cardNames(window)).toEqual(['img1.webp', 'img10.png', 'img2.jpg']);

  // Keyboard: pick up, move right, drop.
  await handle('img1.webp').focus();
  const announcer = window.locator('#DndLiveRegion-0, [id^="DndLiveRegion"]').first();
  await window.keyboard.press('Space');
  await expect(announcer).toContainText('Picked up img1.webp, at position 1 of 3.');
  // dnd-kit starts listening for arrow keys a moment after pick-up; retry a lost key press.
  await expect(async () => {
    await window.keyboard.press('ArrowRight');
    await expect(announcer).toContainText('img1.webp is over position 2 of 3.', { timeout: 1000 });
  }).toPass();
  await window.keyboard.press('Space');
  await expect(announcer).toContainText('img1.webp dropped at position 2 of 3.');
  await expect.poll(() => cardNames(window)).toEqual(['img10.png', 'img1.webp', 'img2.jpg']);

  // Remove one and clear the rest (cancel first, then confirm).
  await window.getByRole('button', { name: 'Remove: img2.jpg' }).click();
  expect(await cardNames(window)).toEqual(['img10.png', 'img1.webp']);
  await window.getByRole('button', { name: 'Clear all' }).click();
  await window.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(window.getByRole('dialog')).toHaveCount(0);
  await expect(window.getByRole('button', { name: 'Clear all' })).toBeFocused();
  expect(await cardNames(window)).toHaveLength(2);
  await window.getByRole('button', { name: 'Clear all' }).click();
  await window.getByRole('dialog').getByRole('button', { name: 'Remove all' }).click();
  await expect(window.locator('li[data-item-id]')).toHaveCount(0);
  await expect(window.getByRole('button', { name: 'Select images' })).toBeFocused();
});

test('rejects unsupported, fake and empty files and lists them', async () => {
  const { window } = launched;
  await pickFiles(window, [
    fixture('unsupported.gif'),
    fixture('not-an-image.png'),
    fixture('empty.png'),
    fixture('landscape.png'),
  ]);
  const alert = window.getByRole('alert');
  await expect(alert).toContainText('3 files could not be added');
  await expect(alert).toContainText('unsupported.gif: unsupported format');
  await expect(alert).toContainText('not-an-image.png: unsupported format');
  await expect(alert).toContainText('empty.png: the file is empty');
  await waitForThumbnails(window, 1);
  expect(await cardNames(window)).toEqual(['landscape.png']);
});

test('reports a corrupt image and removes it from the list', async () => {
  const { window } = launched;
  await pickFiles(window, [fixture('corrupt.jpg'), fixture('photo-landscape.jpg')]);
  const dialog = window.getByRole('dialog');
  await expect(dialog).toContainText('1 image could not be read');
  await expect(dialog).toContainText('corrupt.jpg');
  await dialog.getByRole('button', { name: 'Got it' }).click();
  await waitForThumbnails(window, 1);
  expect(await cardNames(window)).toEqual(['photo-landscape.jpg']);
});

test('adds duplicates again with a notice', async () => {
  const { window } = launched;
  // Same file on disk (same name, size and modification date) selected twice.
  await pickFiles(window, [fixturePath('landscape.png')]);
  await waitForThumbnails(window, 1);
  await pickFiles(window, [fixturePath('landscape.png')]);
  await expect(
    window.getByText('“landscape.png” was already in the list; it was added again.'),
  ).toBeVisible();
  await waitForThumbnails(window, 2);
});

test('uses fixed page sizes with centered images and validates custom margins', async () => {
  const { window, app } = launched;
  await pickFiles(window, [fixture('photo-landscape.jpg'), fixture('transparent.png')]);
  await waitForThumbnails(window, 2);

  await window.getByRole('radio', { name: /Fixed size/ }).click();
  await window.getByRole('radio', { name: 'Letter' }).click();
  await window.getByRole('radio', { name: 'Landscape' }).click();
  await window.getByRole('radio', { name: 'Custom' }).click();
  const margin = window.getByRole('textbox', { name: 'Custom margin (mm)' });
  await margin.fill('60');
  await expect(window.getByText('Enter a value between 0 and 50 mm.')).toBeVisible();
  await expect(window.getByRole('button', { name: 'Create PDF' })).toBeDisabled();
  await margin.fill('12,5');
  await expect(window.getByRole('button', { name: 'Create PDF' })).toBeEnabled();

  await createPdf(window);
  const target = join(outputDir, 'letter.pdf');
  await stubSaveDialog(app, { filePath: target });
  await window.getByRole('button', { name: 'Download' }).click();
  await expect(window.getByText('PDF saved: letter.pdf')).toBeVisible();
  expect(await readPdfPageSizes(target)).toEqual([
    [792, 612],
    [792, 612],
  ]);
});

test('cancelling Save as keeps the result; going back keeps the list and options', async () => {
  const { window, app } = launched;
  await pickFiles(window, [fixture('landscape.png'), fixture('lossless.webp')]);
  await waitForThumbnails(window, 2);
  await window.getByRole('radio', { name: /Fixed size/ }).click();

  await createPdf(window);
  await stubSaveDialog(app, 'cancel');
  await window.getByRole('button', { name: 'Download' }).click();
  await expect(window.getByRole('heading', { name: 'Your PDF is ready' })).toBeVisible();
  await expect(window.getByRole('dialog')).toHaveCount(0);

  await window.getByRole('button', { name: 'Back to list' }).click();
  await expect(window.getByRole('button', { name: 'Create PDF' })).toBeFocused();
  expect(await cardNames(window)).toEqual(['landscape.png', 'lossless.webp']);
  await expect(window.getByRole('radio', { name: /Fixed size/ })).toBeChecked();
});

test('validates the output file name', async () => {
  const { window } = launched;
  await pickFiles(window, [fixture('landscape.png')]);
  await waitForThumbnails(window, 1);
  await createPdf(window);
  const nameField = window.getByRole('textbox', { name: 'File name' });
  const download = window.getByRole('button', { name: 'Download' });

  await nameField.fill('');
  await expect(window.getByText('Type a name for the file.')).toBeVisible();
  await expect(download).toBeDisabled();
  await nameField.fill('a:b');
  await expect(window.getByText(/cannot contain these characters/)).toBeVisible();
  await expect(download).toBeDisabled();
  await nameField.fill('ok');
  await expect(download).toBeEnabled();
});
