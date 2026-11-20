import ProbeWorker from '@/workers/image-probe.worker?worker';
import type { ProbeResponse } from '@/workers/image-probe.protocol';

export type ProbeResult =
  { ok: true; width: number; height: number; thumbnail: Blob } | { ok: false };

/** Reads image dimensions and thumbnails in a worker, one image at a time. */
export interface ImageProbe {
  probe(id: string, file: Blob): Promise<ProbeResult>;
  /** Stops the worker; pending probes never resolve. */
  dispose(): void;
}

interface Job {
  id: string;
  file: Blob;
  resolve(result: ProbeResult): void;
}

export function createImageProbe(createWorker: () => Worker = () => new ProbeWorker()): ImageProbe {
  let worker: Worker | null = null;
  const queue: Job[] = [];
  let current: Job | null = null;

  const next = () => {
    if (current || queue.length === 0) return;
    current = queue.shift() ?? null;
    if (!current) return;
    worker ??= createWorker();
    worker.onmessage = (event: MessageEvent<ProbeResponse>) => {
      const job = current;
      current = null;
      if (job && event.data.id === job.id) {
        const { data } = event;
        job.resolve(
          data.ok
            ? { ok: true, width: data.width, height: data.height, thumbnail: data.thumbnail }
            : { ok: false },
        );
      }
      next();
    };
    worker.onerror = () => {
      const job = current;
      current = null;
      job?.resolve({ ok: false });
      // A crashed worker cannot be trusted with the next image.
      worker?.terminate();
      worker = null;
      next();
    };
    worker.postMessage({ id: current.id, file: current.file });
  };

  return {
    probe(id, file) {
      return new Promise((resolve) => {
        queue.push({ id, file, resolve });
        next();
      });
    },
    dispose() {
      queue.length = 0;
      current = null;
      worker?.terminate();
      worker = null;
    },
  };
}
