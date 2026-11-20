import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * Moves keyboard focus to the new page's main heading after navigation so screen-reader and
 * keyboard users know the page changed (FR-025). Also resets the scroll position.
 */
export function RouteFocus() {
  const { pathname } = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const scrollContainer = document.getElementById('scroll-container');
    if (scrollContainer) scrollContainer.scrollTop = 0;
    document.querySelector<HTMLElement>('#main-content h1')?.focus();
  }, [pathname]);

  return null;
}
