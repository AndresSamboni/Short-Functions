import { useEffect, useRef, useState, type DragEvent, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { acceptAttribute } from '@/lib/file-validation';
import { cn } from '@/lib/utils';
import type { AcceptedFileType } from '@/types/tool';

interface FileDropzoneProps {
  accept: readonly AcceptedFileType[];
  onFiles(files: File[]): void;
  title: string;
  hint?: string;
  buttonLabel: string;
  /** Smaller, single-row variant shown once the list has items. */
  compact?: boolean;
  disabled?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
}

const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');

/**
 * Drop zone plus a "select files" button that opens the native picker (FR-001, FR-002).
 * Keyboard users reach the button inside the zone. Files are always re-validated by the caller.
 */
export function FileDropzone({
  accept,
  onFiles,
  title,
  hint,
  buttonLabel,
  compact = false,
  disabled = false,
  buttonRef,
}: FileDropzoneProps) {
  const { t } = useTranslation('files');
  const inputRef = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const [dragging, setDragging] = useState(false);

  // Dropping a file outside the zone must never make the window navigate to it.
  useEffect(() => {
    const prevent = (event: globalThis.DragEvent) => event.preventDefault();
    window.addEventListener('dragover', prevent);
    window.addEventListener('drop', prevent);
    return () => {
      window.removeEventListener('dragover', prevent);
      window.removeEventListener('drop', prevent);
    };
  }, []);

  const onDragEnter = (event: DragEvent) => {
    if (disabled || !hasFiles(event)) return;
    event.preventDefault();
    depth.current += 1;
    setDragging(true);
  };
  const onDragOver = (event: DragEvent) => {
    if (disabled || !hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };
  const onDragLeave = () => {
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    depth.current = 0;
    setDragging(false);
    if (disabled) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFiles(files);
  };

  const Icon = compact ? Plus : Upload;

  return (
    // Dropping is a pointer-only shortcut; keyboard users use the button inside the zone.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      data-testid="file-dropzone"
      data-dragging={dragging || undefined}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        'flex rounded-2xl border-2 border-dashed border-input bg-card/60 transition-colors',
        compact
          ? 'flex-wrap items-center justify-center gap-3 px-4 py-3 text-sm'
          : 'flex-col items-center justify-center gap-3 px-6 py-14 text-center',
        dragging && 'border-primary bg-primary/5',
        disabled && 'opacity-60',
      )}
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-xl text-primary',
          compact ? 'size-8 bg-secondary' : 'size-14 bg-secondary',
        )}
      >
        <Icon className={compact ? 'size-4' : 'size-7'} aria-hidden="true" />
      </span>
      <div className={cn('flex flex-col gap-1', compact && 'text-muted-foreground')}>
        <p className={cn(compact ? 'font-medium' : 'text-lg font-semibold')}>
          {dragging ? t('dropzone.active') : title}
        </p>
        {hint && !compact && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      <Button
        ref={buttonRef}
        type="button"
        size={compact ? 'sm' : 'lg'}
        variant={compact ? 'outline' : 'default'}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        {buttonLabel}
      </Button>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept={acceptAttribute(accept)}
        data-testid="file-input"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          // Reset so that choosing the same file again fires `change`.
          event.target.value = '';
          if (files.length > 0) onFiles(files);
        }}
      />
    </div>
  );
}
