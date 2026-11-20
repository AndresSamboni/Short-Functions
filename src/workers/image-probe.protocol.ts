/** Messages exchanged with `image-probe.worker.ts` (data-model.md). */
export interface ProbeRequest {
  id: string;
  file: Blob;
}

export type ProbeResponse =
  | { id: string; ok: true; width: number; height: number; thumbnail: Blob }
  | { id: string; ok: false };
