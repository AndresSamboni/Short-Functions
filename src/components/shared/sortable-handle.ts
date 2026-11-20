import type { HTMLAttributes } from 'react';

/** What a sortable item hands to its drag handle (the element users grab or focus). */
export interface SortableHandle {
  setActivator(element: HTMLElement | null): void;
  activatorProps: HTMLAttributes<HTMLElement>;
  isDragging: boolean;
}
