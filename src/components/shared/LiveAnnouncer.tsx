import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type Announce = (message: string) => void;

const NBSP = String.fromCharCode(0xa0);

const AnnouncerContext = createContext<Announce>(() => undefined);

/**
 * Polite live region for status messages (FR-042). Repeating the same message toggles a
 * trailing non-breaking space so screen readers announce it again.
 */
export function LiveAnnouncer({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const announce = useCallback<Announce>((next) => {
    setMessage((previous) => (previous === next ? `${next}${NBSP}` : next));
  }, []);

  return (
    <AnnouncerContext.Provider value={announce}>
      {children}
      <div role="status" aria-live="polite" className="sr-only" data-testid="live-announcer">
        {message}
      </div>
    </AnnouncerContext.Provider>
  );
}

export function useAnnouncer(): Announce {
  return useContext(AnnouncerContext);
}
