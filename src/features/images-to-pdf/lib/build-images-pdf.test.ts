// @vitest-environment node
import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  type PDFPage,
} from 'pdf-lib';
import { readFixture } from '@/test/fixtures';
import { describe, expect, it, vi } from 'vitest';
import { buildImagesPdf, type ImageFormat, type ImageSource } from './build-images-pdf';
import { mmToPt, type PageOptions } from './page-layout';

const fixture = readFixture;

const source = (name: string, format: ImageFormat, bytes = fixture(name)): ImageSource => ({
  id: name,
  name,
  format,
  read: () => Promise.resolve(bytes),
});

/** Fake WEBP decoder: tests run in Node, so a known PNG stands in for the decoded pixels. */
const webpToPng = vi.fn(() => Promise.resolve(fixture('landscape.png')));

async function build(sources: ImageSource[], options: PageOptions = { mode: 'fit' }) {
  const result = await buildImagesPdf(sources, options, { webpToPng });
  if (!result.ok) throw new Error(`unexpected failures: ${JSON.stringify(result.failures)}`);
  return { result, doc: await PDFDocument.load(result.pdf) };
}

function pageImage(page: PDFPage): PDFRawStream {
  const xObjects = page.node.Resources()?.lookup(PDFName.of('XObject'), PDFDict);
  const [, ref] = xObjects?.entries()[0] ?? [];
  const stream = ref ? page.doc.context.lookup(ref) : undefined;
  if (!(stream instanceof PDFRawStream)) throw new Error('image stream not found');
  return stream;
}

function pageContent(page: PDFPage): string {
  const contents = page.node.Contents();
  const streams = contents instanceof PDFArray ? contents.asArray() : [contents];
  return streams
    .map((ref) => {
      const stream = ref ? page.doc.context.lookup(ref) : undefined;
      if (!(stream instanceof PDFRawStream)) throw new Error('content stream not found');
      return new TextDecoder().decode(decodePDFRawStream(stream).decode());
    })
    .join('\n');
}

/** Operands of the first `cm` operator of the page. */
function drawMatrix(page: PDFPage): number[] {
  const match = /((?:-?[\d.]+\s+){6})cm/.exec(pageContent(page));
  if (!match?.[1]) throw new Error('cm operator not found');
  return match[1].trim().split(/\s+/).map(Number);
}

describe('buildImagesPdf', () => {
  it('creates one page per image, in order, sized to each image', async () => {
    const { result, doc } = await build([
      source('landscape.png', 'png'),
      source('photo-portrait.jpg', 'jpeg'),
      source('photo-landscape.jpg', 'jpeg'),
      source('lossy.webp', 'webp'),
    ]);
    expect(result.pageCount).toBe(4);
    expect(doc.getPages().map((page) => [page.getWidth(), page.getHeight()])).toEqual([
      [200, 100],
      [100, 150],
      [300, 200],
      [200, 100], // size of the fake decoder output
    ]);
    expect(webpToPng).toHaveBeenCalledWith(fixture('lossy.webp'));
  });

  it('embeds JPEG bytes unchanged', async () => {
    const { doc } = await build([source('photo-landscape.jpg', 'jpeg')]);
    const stream = pageImage(doc.getPage(0));
    expect(stream.dict.get(PDFName.of('Filter'))).toBe(PDFName.of('DCTDecode'));
    expect(stream.getContents()).toEqual(fixture('photo-landscape.jpg'));
  });

  it('keeps PNG transparency as a soft mask', async () => {
    const { doc } = await build([source('transparent.png', 'png')]);
    expect(pageImage(doc.getPage(0)).dict.has(PDFName.of('SMask'))).toBe(true);
  });

  it('shows EXIF-rotated JPEGs upright without re-encoding them', async () => {
    const { doc } = await build([source('exif-rotated.jpg', 'jpeg')]);
    const page = doc.getPage(0);
    expect([page.getWidth(), page.getHeight()]).toEqual([80, 160]);
    expect(drawMatrix(page)).toEqual([0, -160, 80, 0, 0, 160]);
    expect(pageImage(page).getContents()).toEqual(fixture('exif-rotated.jpg'));
  });

  it('places images on fixed-size pages, centered and never enlarged', async () => {
    const { doc } = await build([source('photo-landscape.jpg', 'jpeg')], {
      mode: 'fixed',
      size: 'a4',
      orientation: 'landscape',
      margin: { preset: 'normal' },
    });
    const page = doc.getPage(0);
    expect(page.getWidth()).toBeCloseTo(mmToPt(297), 2);
    expect(page.getHeight()).toBeCloseTo(mmToPt(210), 2);
    const [a, b, c, d, e, f] = drawMatrix(page);
    expect([a, b, c, d]).toEqual([300, 0, 0, 200]);
    expect(e).toBeCloseTo((mmToPt(297) - 300) / 2, 2);
    expect(f).toBeCloseTo((mmToPt(210) - 200) / 2, 2);
  });

  it('reports progress after every image', async () => {
    const onProgress = vi.fn();
    await buildImagesPdf(
      [source('landscape.png', 'png'), source('photo-portrait.jpg', 'jpeg')],
      { mode: 'fit' },
      { webpToPng, onProgress },
    );
    expect(onProgress.mock.calls).toEqual([
      [1, 2],
      [2, 2],
    ]);
  });

  it('collects every failure and produces no PDF', async () => {
    const result = await buildImagesPdf(
      [
        source('landscape.png', 'png'),
        source('not-an-image.png', 'png'),
        { id: 'gone', name: 'gone.jpg', format: 'jpeg', read: () => Promise.reject(new Error()) },
      ],
      { mode: 'fit' },
      { webpToPng },
    );
    expect(result).toEqual({
      ok: false,
      failures: [
        { id: 'not-an-image.png', name: 'not-an-image.png' },
        { id: 'gone', name: 'gone.jpg' },
      ],
    });
  });
});
