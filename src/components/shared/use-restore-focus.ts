import { useCallback, useRef } from 'react';

/**
 * Returns focus to the element that was focused when a dialog opened (FR-041). Radix only does
 * this for dialogs opened through a `DialogTrigger`; programmatic dialogs would otherwise send
 * focus to `<body>`. A caller may still decide by calling `preventDefault()` first.
 */
export function useRestoreFocus(onCloseAutoFocus?: (event: Event) => void) {
  const previous = useRef<HTMLElement | null>(null);

  const onOpenAutoFocus = useCallback(() => {
    previous.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, []);

  const handleCloseAutoFocus = useCallback(
    (event: Event) => {
      onCloseAutoFocus?.(event);
      const target = previous.current;
      previous.current = null;
      if (event.defaultPrevented || !target?.isConnected) return;
      event.preventDefault();
      target.focus();
    },
    [onCloseAutoFocus],
  );

  return { onOpenAutoFocus, onCloseAutoFocus: handleCloseAutoFocus };
}
