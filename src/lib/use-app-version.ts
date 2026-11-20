import { useEffect, useState } from 'react';

let versionPromise: Promise<string> | null = null;

/** Reads the application version once through the preload bridge and caches it. */
export function useAppVersion(): string | null {
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    versionPromise ??= window.shortFunctions.app.getVersion();
    versionPromise
      .then((value) => {
        if (active) setVersion(value);
      })
      .catch((error: unknown) => {
        versionPromise = null;
        console.error('Failed to read the application version', error);
      });
    return () => {
      active = false;
    };
  }, []);

  return version;
}

/** Test helper: forget the cached version. */
export function resetAppVersionCache(): void {
  versionPromise = null;
}
