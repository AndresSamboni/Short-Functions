import { useCallback, useEffect, useRef, useState } from 'react';
import { validateFiles, type FileRejection } from '@/lib/file-validation';
import { createImageProbe, type ImageProbe } from '@/lib/image-probe';
import { moveBy, moveItem, reverseOrder, sortByName } from '@/lib/list-order';
import type { ImageFormat } from '../lib/build-images-pdf';
import { IMAGE_FORMATS } from '../lib/image-format';

export interface ImageItem {
  id: string;
  file: File;
  name: string;
  size: number;
  format: ImageFormat;
  status: 'loading' | 'ready';
  width?: number;
  height?: number;
  thumbnailUrl?: string;
}

export interface AddFilesResult {
  added: number;
  rejections: FileRejection[];
  /** Names of added files that were already in the list (FR-006). */
  duplicates: string[];
}

export interface FailedImage {
  id: string;
  name: string;
}

const duplicateKey = (file: File) => `${file.name}\u0000${file.size}\u0000${file.lastModified}`;

/**
 * Image list state: validation, duplicate detection, worker probing (dimensions + thumbnail),
 * ordering and object-URL lifecycle (FR-044).
 */
export function useImageItems(createProbe: () => ImageProbe = createImageProbe) {
  const [items, setItems] = useState<ImageItem[]>([]);
  const [failed, setFailed] = useState<FailedImage[]>([]);
  const itemsRef = useRef<ImageItem[]>([]);
  const probeRef = useRef<ImageProbe | null>(null);
  const urlsRef = useRef(new Map<string, string>());

  const update = useCallback((next: (current: ImageItem[]) => ImageItem[]) => {
    itemsRef.current = next(itemsRef.current);
    setItems(itemsRef.current);
  }, []);

  const revoke = useCallback((ids: Iterable<string>) => {
    for (const id of ids) {
      const url = urlsRef.current.get(id);
      if (url) URL.revokeObjectURL(url);
      urlsRef.current.delete(id);
    }
  }, []);

  useEffect(() => {
    const probe = createProbe();
    probeRef.current = probe;
    const urls = urlsRef.current;
    return () => {
      probe.dispose();
      probeRef.current = null;
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, [createProbe]);

  const probeItem = useCallback(
    (item: ImageItem) => {
      const probe = probeRef.current;
      if (!probe) return;
      void probe.probe(item.id, item.file).then((result) => {
        if (probeRef.current !== probe) return; // unmounted meanwhile
        const stillListed = itemsRef.current.some((current) => current.id === item.id);
        if (!stillListed) return;
        if (!result.ok) {
          update((current) => current.filter((candidate) => candidate.id !== item.id));
          setFailed((current) => [...current, { id: item.id, name: item.name }]);
          return;
        }
        const thumbnailUrl = URL.createObjectURL(result.thumbnail);
        urlsRef.current.set(item.id, thumbnailUrl);
        update((current) =>
          current.map((candidate) =>
            candidate.id === item.id
              ? {
                  ...candidate,
                  status: 'ready',
                  width: result.width,
                  height: result.height,
                  thumbnailUrl,
                }
              : candidate,
          ),
        );
      });
    },
    [update],
  );

  const addFiles = useCallback(
    async (files: readonly File[]): Promise<AddFilesResult> => {
      const results = await validateFiles(files, IMAGE_FORMATS);
      const known = new Set(itemsRef.current.map((item) => duplicateKey(item.file)));
      const rejections: FileRejection[] = [];
      const duplicates: string[] = [];
      const added: ImageItem[] = [];

      for (const result of results) {
        if (!result.ok) {
          rejections.push({ name: result.file.name, reason: result.reason });
          continue;
        }
        const key = duplicateKey(result.file);
        if (known.has(key)) duplicates.push(result.file.name);
        known.add(key);
        added.push({
          id: crypto.randomUUID(),
          file: result.file,
          name: result.file.name,
          size: result.file.size,
          format: result.format as ImageFormat,
          status: 'loading',
        });
      }

      if (added.length > 0) {
        update((current) => [...current, ...added]);
        added.forEach(probeItem);
      }
      return { added: added.length, rejections, duplicates };
    },
    [probeItem, update],
  );

  const remove = useCallback(
    (ids: readonly string[]) => {
      const set = new Set(ids);
      revoke(set);
      update((current) => current.filter((item) => !set.has(item.id)));
    },
    [revoke, update],
  );

  const clear = useCallback(() => {
    revoke(itemsRef.current.map((item) => item.id));
    update(() => []);
  }, [revoke, update]);

  return {
    items,
    failed,
    dismissFailed: useCallback(() => setFailed([]), []),
    addFiles,
    remove,
    clear,
    reorder: useCallback(
      (from: number, to: number) => update((current) => moveItem(current, from, to)),
      [update],
    ),
    move: useCallback(
      (index: number, delta: number) => update((current) => moveBy(current, index, delta)),
      [update],
    ),
    reverse: useCallback(() => update(reverseOrder), [update]),
    sortByName: useCallback(
      () => update((current) => sortByName(current, (item) => item.name)),
      [update],
    ),
  };
}
