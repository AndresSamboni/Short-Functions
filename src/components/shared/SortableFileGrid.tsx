import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import type { SortableHandle } from './sortable-handle';
import { SortableGridItem } from './SortableGridItem';

interface SortableFileGridProps<T extends { id: string }> {
  items: readonly T[];
  /** Accessible name of the list. */
  label: string;
  getName(item: T): string;
  onReorder(from: number, to: number): void;
  renderItem(item: T, index: number, handle: SortableHandle): ReactNode;
  disabled?: boolean;
}

/**
 * Responsive grid reorderable with the mouse and the keyboard, with translated screen-reader
 * instructions and announcements (FR-014, FR-015). Shared by every tool with a file list.
 */
export function SortableFileGrid<T extends { id: string }>({
  items,
  label,
  getName,
  onReorder,
  renderItem,
  disabled = false,
}: SortableFileGridProps<T>) {
  const { t } = useTranslation('files');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = useMemo(() => items.map((item) => item.id), [items]);

  const announcements = useMemo<Announcements>(() => {
    const total = items.length;
    const indexOf = (id: UniqueIdentifier) => ids.indexOf(String(id));
    const nameOf = (id: UniqueIdentifier) => {
      const item = items[indexOf(id)];
      return item ? getName(item) : '';
    };
    const describe = (key: string, id: UniqueIdentifier, positionId: UniqueIdentifier) =>
      t(key, { name: nameOf(id), position: indexOf(positionId) + 1, total });
    return {
      onDragStart: ({ active }) => describe('sortable.picked', active.id, active.id),
      // Hovering its own position right after pick-up must not replace the "picked" message.
      onDragOver: ({ active, over }) =>
        over && over.id !== active.id ? describe('sortable.over', active.id, over.id) : undefined,
      onDragEnd: ({ active, over }) =>
        over
          ? describe('sortable.dropped', active.id, over.id)
          : describe('sortable.cancelled', active.id, active.id),
      onDragCancel: ({ active }) => describe('sortable.cancelled', active.id, active.id),
    };
  }, [getName, ids, items, t]);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from !== -1 && to !== -1) onReorder(from, to);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: t('sortable.instructions') },
      }}
    >
      <SortableContext items={ids} strategy={rectSortingStrategy} disabled={disabled}>
        <ul
          aria-label={label}
          className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-4"
        >
          {items.map((item, index) => (
            <SortableGridItem key={item.id} id={item.id} disabled={disabled}>
              {(handle) => renderItem(item, index, handle)}
            </SortableGridItem>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
