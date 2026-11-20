import { useCallback, useEffect, useRef, useState } from 'react';
import type { BuildResult } from '../lib/build-images-pdf';
import {
  startGeneration,
  type GenerationJob,
  type StartGeneration,
} from '../lib/generation-client';

export interface Progress {
  done: number;
  total: number;
}

/** Runs PDF generation in a worker, exposes progress and cancels it when the tool unmounts. */
export function usePdfGeneration(start: StartGeneration = startGeneration) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const jobRef = useRef<GenerationJob | null>(null);

  useEffect(
    () => () => {
      jobRef.current?.cancel();
      jobRef.current = null;
    },
    [],
  );

  const generate = useCallback(
    async (
      images: Parameters<StartGeneration>[0],
      options: Parameters<StartGeneration>[1],
    ): Promise<BuildResult> => {
      setProgress({ done: 0, total: images.length });
      const job = start(images, options, (done, total) => setProgress({ done, total }));
      jobRef.current = job;
      try {
        return await job.result;
      } finally {
        if (jobRef.current === job) jobRef.current = null;
        setProgress(null);
      }
    },
    [start],
  );

  return { progress, generating: progress !== null, generate };
}
