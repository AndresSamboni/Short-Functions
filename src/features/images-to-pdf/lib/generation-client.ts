import PdfWorker from '@/workers/images-to-pdf.worker?worker';
import type { BuildMessage, BuildRequest } from '@/workers/images-to-pdf.protocol';
import type { BuildResult } from './build-images-pdf';

export interface GenerationJob {
  result: Promise<BuildResult>;
  /** Terminates the worker; `result` never settles afterwards. */
  cancel(): void;
}

export type StartGeneration = (
  images: BuildRequest['images'],
  options: BuildRequest['options'],
  onProgress: (done: number, total: number) => void,
) => GenerationJob;

/** Runs one PDF build in a dedicated worker that is terminated when the build ends. */
export const startGeneration: StartGeneration = (images, options, onProgress) => {
  const worker = new PdfWorker();
  const result = new Promise<BuildResult>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<BuildMessage>) => {
      const message = event.data;
      if (message.type === 'progress') {
        onProgress(message.done, message.total);
        return;
      }
      worker.terminate();
      resolve(
        message.type === 'done'
          ? { ok: true, pdf: new Uint8Array(message.pdf), pageCount: message.pageCount }
          : { ok: false, failures: message.failures },
      );
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || 'PDF worker failed'));
    };
  });
  const request: BuildRequest = { type: 'build', images, options };
  worker.postMessage(request);
  return { result, cancel: () => worker.terminate() };
};
