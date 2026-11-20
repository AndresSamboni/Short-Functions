import { describe, expect, it, vi } from 'vitest';
import { createImageProbe } from './image-probe';

vi.mock('@/workers/image-probe.worker?worker', () => ({ default: class {} }));

/** Fake worker that records requests and lets the test answer them. */
class FakeWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  requests: { id: string }[] = [];
  terminate = vi.fn();
  postMessage(request: { id: string }) {
    this.requests.push(request);
  }
  reply(data: unknown) {
    this.onmessage?.({ data } as MessageEvent);
  }
}

describe('createImageProbe', () => {
  it('probes one image at a time, in order', async () => {
    const worker = new FakeWorker();
    const probe = createImageProbe(() => worker as unknown as Worker);
    const first = probe.probe('1', new Blob());
    const second = probe.probe('2', new Blob());
    expect(worker.requests.map((request) => request.id)).toEqual(['1']);

    const thumbnail = new Blob();
    worker.reply({ id: '1', ok: true, width: 10, height: 20, thumbnail });
    await expect(first).resolves.toEqual({ ok: true, width: 10, height: 20, thumbnail });
    expect(worker.requests.map((request) => request.id)).toEqual(['1', '2']);

    worker.reply({ id: '2', ok: false });
    await expect(second).resolves.toEqual({ ok: false });
  });

  it('fails the current image and recreates the worker after a crash', async () => {
    const workers: FakeWorker[] = [];
    const probe = createImageProbe(() => {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker as unknown as Worker;
    });
    const first = probe.probe('1', new Blob());
    const second = probe.probe('2', new Blob());
    workers[0]?.onerror?.({} as ErrorEvent);
    await expect(first).resolves.toEqual({ ok: false });
    expect(workers[0]?.terminate).toHaveBeenCalled();
    expect(workers).toHaveLength(2);
    workers[1]?.reply({ id: '2', ok: false });
    await expect(second).resolves.toEqual({ ok: false });
  });

  it('terminates the worker on dispose', () => {
    const worker = new FakeWorker();
    const probe = createImageProbe(() => worker as unknown as Worker);
    void probe.probe('1', new Blob());
    probe.dispose();
    expect(worker.terminate).toHaveBeenCalled();
  });
});
