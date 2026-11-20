import { useState } from 'react';
import { LiveAnnouncer } from '@/components/shared/LiveAnnouncer';
import { ImagesToPdfTool } from './ImagesToPdfTool';

/**
 * Tool page for Images to PDF (registered in `tools.registry.ts`). After a successful save the
 * tool is remounted so every piece of state returns to its defaults (FR-035).
 */
export function ImagesToPdfPage() {
  const [session, setSession] = useState(0);
  return (
    <LiveAnnouncer>
      <ImagesToPdfTool
        key={session}
        focusPickerOnMount={session > 0}
        onReset={() => setSession((value) => value + 1)}
      />
    </LiveAnnouncer>
  );
}
