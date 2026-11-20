import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, GripVertical, LoaderCircle, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SortableHandle } from './sortable-handle';
import { TooltipIconButton } from './TooltipIconButton';

interface SortableFileCardProps {
  position: number;
  total: number;
  name: string;
  /** Secondary facts, e.g. size and dimensions. */
  meta: readonly string[];
  /** Text alternative of the thumbnail, including position and name (FR-009). */
  thumbnailAlt: string;
  thumbnailUrl?: string;
  handle: SortableHandle;
  onMoveBefore(): void;
  onMoveAfter(): void;
  onRemove(): void;
  disabled?: boolean;
}

/**
 * Card of a sortable file list. The thumbnail is the drag handle (mouse and keyboard); move and
 * remove actions are separate icon buttons (FR-008, FR-012, FR-016).
 */
export function SortableFileCard({
  position,
  total,
  name,
  meta,
  thumbnailAlt,
  thumbnailUrl,
  handle: { setActivator, activatorProps, isDragging },
  onMoveBefore,
  onMoveAfter,
  onRemove,
  disabled = false,
}: SortableFileCardProps) {
  const { t } = useTranslation('files');

  return (
    <article
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow',
        isDragging ? 'shadow-xl ring-2 ring-primary' : 'hover:shadow-md',
      )}
    >
      <button
        ref={setActivator}
        type="button"
        data-action="drag"
        disabled={disabled}
        {...activatorProps}
        className={cn(
          'group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-muted outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:ring-inset',
          'bg-[conic-gradient(var(--color-border)_25%,transparent_0_50%,var(--color-border)_0_75%,transparent_0)] bg-size-[16px_16px]',
          disabled ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing',
        )}
      >
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={thumbnailAlt}
            draggable={false}
            className="size-full object-contain p-2"
          />
        ) : (
          <>
            <LoaderCircle
              className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span className="sr-only">
              {thumbnailAlt}. {t('card.loading')}
            </span>
          </>
        )}
        <span
          aria-hidden="true"
          className="absolute top-2 left-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground shadow"
        >
          {position}
        </span>
        <span
          aria-hidden="true"
          className="absolute top-2 right-2 rounded-md bg-card/90 p-0.5 text-muted-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <GripVertical className="size-4" />
        </span>
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-3 pt-2.5">
        <p className="truncate text-sm font-semibold" title={name}>
          {name}
        </p>
        <p className="truncate text-xs text-muted-foreground">{meta.join(' · ')}</p>
      </div>

      <div className="flex items-center justify-between px-1.5 pt-1 pb-1.5">
        <div className="flex">
          <TooltipIconButton
            label={t('card.moveBeforeLabel', { name })}
            tooltip={t('card.moveBefore')}
            data-action="move-before"
            disabled={disabled || position === 1}
            onClick={onMoveBefore}
          >
            <ChevronLeft aria-hidden="true" />
          </TooltipIconButton>
          <TooltipIconButton
            label={t('card.moveAfterLabel', { name })}
            tooltip={t('card.moveAfter')}
            data-action="move-after"
            disabled={disabled || position === total}
            onClick={onMoveAfter}
          >
            <ChevronRight aria-hidden="true" />
          </TooltipIconButton>
        </div>
        <TooltipIconButton
          label={t('card.removeLabel', { name })}
          tooltip={t('card.remove')}
          data-action="remove"
          disabled={disabled}
          onClick={onRemove}
          className="hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 aria-hidden="true" />
        </TooltipIconButton>
      </div>
    </article>
  );
}
