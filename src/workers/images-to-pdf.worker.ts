import { buildImagesPdf } from '@/features/images-to-pdf/lib/build-images-pdf';
import type { WorkerScope } from './worker-scope';
import type { BuildMessage, BuildRequest } from './images-to-pdf.protocol';

/**
 * Builds the PDF off the main thread (constitution X). WEBP is decoded by the browser and
 * re-encoded losslessly to PNG; JPEG and PNG bytes go straight to pdf-lib.
 */
const scope = self as unknown as WorkerScope;

async function webpToPng(bytes: Uint8Array): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: 'image/webp' }), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D context unavailable');
    context.drawImage(bitmap, 0, 0);
    const png = await canvas.convertToBlob({ type: 'image/png' });
    return new Uint8Array(await png.arrayBuffer());
  } finally {
    bitmap.close();
  }
}

const post = (message: BuildMessage, transfer: Transferable[] = []) =>
  scope.postMessage(message, transfer);

scope.onmessage = async (event: MessageEvent<BuildRequest>) => {
  const { images, options } = event.data;
  const result = await buildImagesPdf(
    images.map(({ id, name, format, file }) => ({
      id,
      name,
      format,
      read: async () => new Uint8Array(await file.arrayBuffer()),
    })),
    options,
    {
      webpToPng,
      onProgress: (done, total) => post({ type: 'progress', done, total }),
    },
  );
  if (!result.ok) {
    post({ type: 'failed', failures: result.failures });
    return;
  }
  const pdf = result.pdf.buffer.slice(
    result.pdf.byteOffset,
    result.pdf.byteOffset + result.pdf.byteLength,
  ) as ArrayBuffer;
  post({ type: 'done', pdf, pageCount: result.pageCount }, [pdf]);
};
