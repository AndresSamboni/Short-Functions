import { useEffect } from 'react';

/** Ctrl+K (or Cmd+K) without other modifiers. */
export function isSearchShortcut(event: KeyboardEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === 'k'
  );
}

/**
 * Runs `onTrigger` when the shortcut is pressed. Ignored while a modal dialog is open so the
 * dialog keeps focus. `onTrigger` should be memoized by the caller.
 */
export function useHotkey(matches: (event: KeyboardEvent) => boolean, onTrigger: () => void): void {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (!matches(event)) return;
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      onTrigger();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [matches, onTrigger]);
}
