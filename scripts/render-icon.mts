/**
 * Renders the brand logo (src/assets/logo.svg) into the application icons used by the
 * window, taskbar and installer: build/icon.png (512×512) and build/icon.ico (16–256).
 * Usage: pnpm icons
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const root = resolve(import.meta.dirname, '..');
const svg = readFileSync(resolve(root, 'src/assets/logo.svg'), 'utf8');

function renderPng(size: number): Buffer {
  return new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
}

/** Builds an ICO container whose entries are PNG-compressed images (supported since Vista). */
function buildIco(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries: Buffer[] = [];
  let offset = 6 + 16 * images.length;
  for (const { size, png } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.png)]);
}

const icoSizes = [16, 24, 32, 48, 64, 128, 256];
writeFileSync(resolve(root, 'build/icon.png'), renderPng(512));
writeFileSync(
  resolve(root, 'build/icon.ico'),
  buildIco(icoSizes.map((size) => ({ size, png: renderPng(size) }))),
);
console.log('Generated build/icon.png and build/icon.ico');
