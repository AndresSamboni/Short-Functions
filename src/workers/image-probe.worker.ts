import type { WorkerScope } from './worker-scope';
import type { ProbeRequest, ProbeResponse } from './image-probe.protocol';

/** Longest side of the display-only thumbnail, in pixels. */
const THUMBNAIL_SIZE = 320;

const scope = self as unknown as WorkerScope;

/**
 * Reads upright dimensions (EXIF orientation applied by the browser) and renders a small
 * thumbnail. Any decoding failure means the image is unreadable.
 */
scope.onmessage = async (event: MessageEvent<ProbeRequest>) => {
  const { id, file } = event.data;
  let response: ProbeResponse;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    try {
      const { width, height } = bitmap;
      const scale = Math.min(1, THUMBNAIL_SIZE / Math.max(width, height));
      const canvas = new OffscreenCanvas(
        Math.max(1, Math.round(width * scale)),
        Math.max(1, Math.round(height * scale)),
      );
      const context = canvas.getContext('2d');
      if (!context) throw new Error('2D context unavailable');
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const thumbnail = await canvas.convertToBlob({ type: 'image/webp', quality: 0.85 });
      response = { id, ok: true, width, height, thumbnail };
    } finally {
      bitmap.close();
    }
  } catch {
    response = { id, ok: false };
  }
  scope.postMessage(response);
};
