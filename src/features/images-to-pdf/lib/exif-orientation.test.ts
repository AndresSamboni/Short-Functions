// @vitest-environment node
import { readFixture } from '@/test/fixtures';
import { describe, expect, it } from 'vitest';
import {
  orientationMatrix,
  readJpegOrientation,
  swapsDimensions,
  type ExifOrientation,
  type Matrix,
} from './exif-orientation';

const fixture = readFixture;

/** Builds a minimal JPEG with an APP1/Exif segment containing only the orientation tag. */
function jpegWithOrientation(value: number, littleEndian: boolean): Uint8Array {
  const tiff = new DataView(new ArrayBuffer(26));
  tiff.setUint16(0, littleEndian ? 0x4949 : 0x4d4d);
  tiff.setUint16(2, 42, littleEndian);
  tiff.setUint32(4, 8, littleEndian);
  tiff.setUint16(8, 1, littleEndian);
  tiff.setUint16(10, 0x0112, littleEndian);
  tiff.setUint16(12, 3, littleEndian);
  tiff.setUint32(14, 1, littleEndian);
  tiff.setUint16(18, value, littleEndian);
  const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, ...new Uint8Array(tiff.buffer)];
  const length = exif.length + 2;
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, length >> 8, length & 0xff, ...exif, 0xff, 0xd9]);
}

describe('readJpegOrientation', () => {
  it.each([1, 3, 6, 8])('reads orientation %i in both byte orders', (value) => {
    expect(readJpegOrientation(jpegWithOrientation(value, true))).toBe(value);
    expect(readJpegOrientation(jpegWithOrientation(value, false))).toBe(value);
  });

  it('reads the generated fixture', () => {
    expect(readJpegOrientation(fixture('exif-rotated.jpg'))).toBe(6);
    expect(readJpegOrientation(fixture('photo-landscape.jpg'))).toBe(1);
  });

  it('falls back to 1 for invalid data', () => {
    expect(readJpegOrientation(new Uint8Array([1, 2, 3]))).toBe(1);
    expect(readJpegOrientation(jpegWithOrientation(9, true))).toBe(1);
    expect(readJpegOrientation(fixture('corrupt.jpg'))).toBe(1);
    expect(readJpegOrientation(jpegWithOrientation(6, true).slice(0, 20))).toBe(1);
  });
});

describe('swapsDimensions', () => {
  it('is true for 5–8 only', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((o) => swapsDimensions(o as ExifOrientation))).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
      true,
      true,
    ]);
  });
});

describe('orientationMatrix', () => {
  const apply = ([a, b, c, d, e, f]: Matrix, u: number, v: number) => [
    a * u + c * v + e,
    b * u + d * v + f,
  ];
  // Target rectangle: x=10, y=20, width=100, height=50.
  const TL = [10, 70];
  const TR = [110, 70];
  const BL = [10, 20];
  const BR = [110, 20];
  // Where the stored top-left (u=0, v=1) and top-right (u=1, v=1) corners must be displayed.
  const expected: Record<ExifOrientation, [number[], number[]]> = {
    1: [TL, TR],
    2: [TR, TL],
    3: [BR, BL],
    4: [BL, BR],
    5: [TL, BL],
    6: [TR, BR],
    7: [BR, TR],
    8: [BL, TL],
  };

  it.each(Object.entries(expected))('orientation %s maps the stored corners', (key, corners) => {
    const matrix = orientationMatrix(Number(key) as ExifOrientation, 10, 20, 100, 50);
    expect(apply(matrix, 0, 1)).toEqual(corners[0]);
    expect(apply(matrix, 1, 1)).toEqual(corners[1]);
  });
});
