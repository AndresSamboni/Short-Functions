/**
 * JPEG EXIF orientation (tag 0x0112) reader and the PDF transformation matrices that display a
 * stored image upright without re-encoding it (spec 002, FR-028; research R2).
 */

export type ExifOrientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/** PDF `cm` operands `[a, b, c, d, e, f]`. */
export type Matrix = [number, number, number, number, number, number];

const ORIENTATION_TAG = 0x0112;

/** Reads the EXIF orientation of a JPEG. Returns 1 when absent, invalid or unreadable. */
export function readJpegOrientation(bytes: Uint8Array): ExifOrientation {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;

  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return 1;
    const marker = bytes[offset + 1] as number;
    // Start of scan / end of image: no more metadata segments.
    if (marker === 0xda || marker === 0xd9) return 1;
    const length = view.getUint16(offset + 2);
    if (length < 2) return 1;
    if (marker === 0xe1 && isExifHeader(bytes, offset + 4)) {
      return readTiffOrientation(view, offset + 10, offset + 2 + length);
    }
    offset += 2 + length;
  }
  return 1;
}

function isExifHeader(bytes: Uint8Array, start: number): boolean {
  // "Exif\0\0"
  return [0x45, 0x78, 0x69, 0x66, 0x00, 0x00].every((value, i) => bytes[start + i] === value);
}

function readTiffOrientation(view: DataView, tiff: number, end: number): ExifOrientation {
  try {
    if (tiff + 8 > end) return 1;
    const order = view.getUint16(tiff);
    if (order !== 0x4949 && order !== 0x4d4d) return 1;
    const little = order === 0x4949;
    if (view.getUint16(tiff + 2, little) !== 42) return 1;
    const ifd = tiff + view.getUint32(tiff + 4, little);
    if (ifd + 2 > end) return 1;
    const entries = view.getUint16(ifd, little);
    for (let i = 0; i < entries; i += 1) {
      const entry = ifd + 2 + i * 12;
      if (entry + 12 > end) return 1;
      if (view.getUint16(entry, little) === ORIENTATION_TAG) {
        const value = view.getUint16(entry + 8, little);
        return value >= 1 && value <= 8 ? (value as ExifOrientation) : 1;
      }
    }
  } catch {
    return 1;
  }
  return 1;
}

/** Orientations 5–8 swap width and height when displayed upright. */
export function swapsDimensions(orientation: ExifOrientation): boolean {
  return orientation >= 5;
}

/**
 * Matrix that maps the image unit square (as stored) onto the rectangle `x, y, width, height`
 * (upright, PDF coordinates with the origin at the bottom-left) for the given orientation.
 */
export function orientationMatrix(
  orientation: ExifOrientation,
  x: number,
  y: number,
  width: number,
  height: number,
): Matrix {
  const w = width;
  const h = height;
  switch (orientation) {
    case 2:
      return [-w, 0, 0, h, x + w, y];
    case 3:
      return [-w, 0, 0, -h, x + w, y + h];
    case 4:
      return [w, 0, 0, -h, x, y + h];
    case 5:
      return [0, -h, -w, 0, x + w, y + h];
    case 6:
      return [0, -h, w, 0, x, y + h];
    case 7:
      return [0, h, w, 0, x, y];
    case 8:
      return [0, h, -w, 0, x + w, y];
    default:
      return [w, 0, 0, h, x, y];
  }
}
