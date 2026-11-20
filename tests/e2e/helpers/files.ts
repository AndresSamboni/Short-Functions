import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import type { ElectronApplication, Locator, Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { PROJECT_ROOT } from './launch';

export const fixturePath = (name: string) => join(PROJECT_ROOT, 'tests', 'fixtures', name);

export interface FilePayload {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

/** Reads a fixture, optionally under another name (e.g. to test sorting by name). */
export function fixture(name: string, as = name): FilePayload {
  const extension = basename(as).split('.').pop()?.toLowerCase() ?? '';
  return { name: as, mimeType: MIME[extension] ?? '', buffer: readFileSync(fixturePath(name)) };
}

/**
 * Selects files through the hidden `<input type="file">` (what the native picker fills).
 * Paths keep the file's real modification date; payloads get the current time.
 */
export async function pickFiles(page: Page, files: FilePayload[] | string[]): Promise<void> {
  await page.getByTestId('file-input').setInputFiles(files);
}

/** Simulates dropping files from the Explorer onto the drop zone. */
export async function dropFiles(page: Page, files: FilePayload[]): Promise<void> {
  const payload = files.map((file) => ({
    name: file.name,
    type: file.mimeType,
    data: file.buffer.toString('base64'),
  }));
  const dataTransfer = await page.evaluateHandle((items) => {
    const transfer = new DataTransfer();
    for (const item of items) {
      const bytes = Uint8Array.from(atob(item.data), (char) => char.charCodeAt(0));
      transfer.items.add(new File([bytes], item.name, { type: item.type }));
    }
    return transfer;
  }, payload);
  const zone = page.getByTestId('file-dropzone');
  await zone.dispatchEvent('dragenter', { dataTransfer });
  await zone.dispatchEvent('dragover', { dataTransfer });
  await zone.dispatchEvent('drop', { dataTransfer });
}

/** Replaces the native "Save as" dialog in the main process. */
export async function stubSaveDialog(
  app: ElectronApplication,
  choice: { filePath: string } | 'cancel',
): Promise<void> {
  await app.evaluate(({ dialog }, value) => {
    dialog.showSaveDialog = (() =>
      Promise.resolve(
        value === 'cancel'
          ? { canceled: true, filePath: '' }
          : { canceled: false, filePath: value.filePath },
      )) as typeof dialog.showSaveDialog;
  }, choice);
}

export function createOutputDir(): string {
  return mkdtempSync(join(tmpdir(), 'short-functions-output-'));
}

/** Page sizes (in points, rounded to 0.01) of a PDF on disk. */
export async function readPdfPageSizes(path: string): Promise<[number, number][]> {
  const doc = await PDFDocument.load(readFileSync(path));
  const round = (value: number) => Math.round(value * 100) / 100;
  return doc.getPages().map((page) => [round(page.getWidth()), round(page.getHeight())]);
}

/** Names of the cards in the image grid, in order. */
export function cardNames(page: Page): Promise<string[]> {
  return page
    .getByRole('list', { name: /Images|Imágenes/ })
    .locator('li article p[title]')
    .allTextContents();
}

/** Waits until every card shows its thumbnail. */
export async function waitForThumbnails(page: Page, count: number): Promise<void> {
  const list = page.getByRole('list', { name: /Images|Imágenes/ });
  await list
    .locator('li img')
    .nth(count - 1)
    .waitFor();
  await page.waitForFunction(
    (expected) =>
      Array.from(document.querySelectorAll<HTMLImageElement>('li[data-item-id] img')).filter(
        (img) => img.complete && img.naturalWidth > 0,
      ).length === expected,
    count,
  );
}

export async function openImagesToPdf(page: Page): Promise<void> {
  await page.getByRole('link', { name: /^(Images to PDF|Imágenes a PDF)/ }).click();
  await page.getByTestId('file-dropzone').waitFor();
}

/** Drags `source` onto `target` with the mouse in small steps (dnd-kit pointer sensor). */
export async function dragWithMouse(page: Page, source: Locator, target: Locator): Promise<void> {
  const from = await source.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error('drag elements are not visible');
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 10, from.y + from.height / 2, { steps: 5 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 20 });
  await page.mouse.up();
}
