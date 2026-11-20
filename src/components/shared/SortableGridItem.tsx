import type { ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import type { SortableHandle } from './sortable-handle';

interface SortableGridItemProps {
  id: string;
  disabled: boolean;
  children(handle: SortableHandle): ReactNode;
}

/** One `<li>` of `SortableFileGrid`; the drag handle is chosen by the rendered content. */
export function SortableGridItem({ id, disabled, children }: SortableGridItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  return (
    <li
      ref={setNodeRef}
      data-item-id={id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('relative', isDragging && 'z-10 opacity-80')}
    >
      {children({
        setActivator: setActivatorNodeRef,
        activatorProps: { ...attributes, ...listeners },
        isDragging,
      })}
    </li>
  );
}
