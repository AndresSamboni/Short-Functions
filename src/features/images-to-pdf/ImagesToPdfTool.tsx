import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorDialog } from '@/components/shared/ErrorDialog';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { FileRejectionAlert } from '@/components/shared/FileRejectionAlert';
import { useAnnouncer } from '@/components/shared/LiveAnnouncer';
import { SortableFileCard } from '@/components/shared/SortableFileCard';
import { SortableFileGrid } from '@/components/shared/SortableFileGrid';
import { Button } from '@/components/ui/button';
import { timestampedName } from '@/lib/file-name';
import type { FileRejection } from '@/lib/file-validation';
import { formatBytes } from '@/lib/format-bytes';
import { GenerationProgress } from './components/GenerationProgress';
import { ImageListToolbar } from './components/ImageListToolbar';
import { PageOptionsPanel } from './components/PageOptionsPanel';
import { ResultView, type GeneratedPdf } from './components/ResultView';
import { useImageItems, type FailedImage, type ImageItem } from './hooks/use-image-items';
import { usePdfGeneration } from './hooks/use-pdf-generation';
import { IMAGE_FORMATS } from './lib/image-format';
import { arePageOptionsValid, DEFAULT_PAGE_OPTIONS, type PageOptions } from './lib/page-layout';

type FocusTarget = { id: string; action: 'remove' | 'move-before' | 'move-after' } | 'picker';

interface ImagesToPdfToolProps {
  /** Called after a successful save: the page remounts the tool with an empty list. */
  onReset(): void;
  focusPickerOnMount?: boolean;
}

const getName = (item: ImageItem) => item.name;

/** Images to PDF: editing (load, order, options) → generating → result (spec 002). */
export function ImagesToPdfTool({ onReset, focusPickerOnMount = false }: ImagesToPdfToolProps) {
  const { t, i18n } = useTranslation(['imagesToPdf', 'files']);
  const announce = useAnnouncer();
  const list = useImageItems();
  const { items } = list;
  const { progress, generating, generate } = usePdfGeneration();

  const [options, setOptions] = useState<PageOptions>(DEFAULT_PAGE_OPTIONS);
  const [rejections, setRejections] = useState<FileRejection[]>([]);
  const [result, setResult] = useState<GeneratedPdf | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [generationFailures, setGenerationFailures] = useState<FailedImage[]>([]);
  const [unexpectedError, setUnexpectedError] = useState(false);

  const pickerRef = useRef<HTMLButtonElement>(null);
  const createRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<FocusTarget | null>(null);
  const focusCreate = useRef(false);
  const cleared = useRef(false);
  const headingId = useId();
  const hintId = useId();

  useEffect(() => {
    if (focusPickerOnMount) pickerRef.current?.focus();
  }, [focusPickerOnMount]);

  // Keep keyboard focus on a sensible element after the list changes (FR-012).
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    if (target === 'picker') {
      pickerRef.current?.focus();
      return;
    }
    const card = document.querySelector(`[data-item-id="${target.id}"]`);
    const button = card?.querySelector<HTMLButtonElement>(`[data-action="${target.action}"]`);
    if (button && !button.disabled) {
      button.focus();
      return;
    }
    const fallback = target.action === 'move-before' ? 'move-after' : 'move-before';
    card?.querySelector<HTMLButtonElement>(`[data-action="${fallback}"]`)?.focus();
  }, [items]);

  useEffect(() => {
    if (!result && focusCreate.current) {
      focusCreate.current = false;
      createRef.current?.focus();
    }
  }, [result]);

  const handleFiles = useCallback(
    async (files: File[]) => {
      const outcome = await list.addFiles(files);
      setRejections(outcome.rejections);
      for (const name of outcome.duplicates) toast(t('duplicate', { name }));
      if (outcome.added > 0) announce(t('announce.added', { count: outcome.added }));
    },
    [announce, list, t],
  );

  const handleRemove = (index: number) => {
    const item = items[index];
    if (!item) return;
    const neighbour = items[index + 1] ?? items[index - 1];
    pendingFocus.current = neighbour ? { id: neighbour.id, action: 'remove' } : 'picker';
    list.remove([item.id]);
    announce(t('announce.removed', { name: item.name }));
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const item = items[index];
    const target = index + delta;
    if (!item || target < 0 || target >= items.length) return;
    pendingFocus.current = { id: item.id, action: delta < 0 ? 'move-before' : 'move-after' };
    list.move(index, delta);
    announce(t('announce.moved', { name: item.name, position: target + 1, total: items.length }));
  };

  const handleCreate = async () => {
    announce(t('announce.generating'));
    const images = items.map(({ id, name, format, file }) => ({ id, name, format, file }));
    let outcome;
    try {
      outcome = await generate(images, options);
    } catch {
      setUnexpectedError(true);
      return;
    }
    if (!outcome.ok) {
      list.remove(outcome.failures.map((failure) => failure.id));
      setGenerationFailures(outcome.failures);
      return;
    }
    setResult({
      bytes: outcome.pdf,
      pageCount: outcome.pageCount,
      suggestedName: timestampedName('images', new Date()),
    });
    announce(t('announce.ready', { count: outcome.pageCount }));
  };

  if (result) {
    return (
      <ResultView
        result={result}
        onSaved={onReset}
        onBack={() => {
          focusCreate.current = true;
          setResult(null);
        }}
      />
    );
  }

  const decodeFailures = [...list.failed, ...generationFailures];
  const canCreate = items.length > 0 && arePageOptionsValid(options) && !generating;

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_19rem]">
      <section
        aria-labelledby={items.length > 0 ? headingId : undefined}
        aria-label={items.length > 0 ? undefined : t('list.heading')}
        className="flex min-w-0 flex-col gap-4"
      >
        <FileRejectionAlert rejections={rejections} onDismiss={() => setRejections([])} />
        {items.length === 0 ? (
          <FileDropzone
            accept={IMAGE_FORMATS}
            onFiles={(files) => void handleFiles(files)}
            title={t('dropzone.title')}
            hint={t('dropzone.hint')}
            buttonLabel={t('dropzone.button')}
            buttonRef={pickerRef}
            disabled={generating}
          />
        ) : (
          <>
            <ImageListToolbar
              headingId={headingId}
              count={items.length}
              disabled={generating}
              onReverse={() => {
                list.reverse();
                announce(t('announce.reversed'));
              }}
              onSortByName={() => {
                list.sortByName();
                announce(t('announce.sorted'));
              }}
              onClearAll={() => setConfirmClear(true)}
            />
            <SortableFileGrid
              items={items}
              label={t('list.heading')}
              getName={getName}
              disabled={generating}
              onReorder={list.reorder}
              renderItem={(item, index, handle) => (
                <SortableFileCard
                  position={index + 1}
                  total={items.length}
                  name={item.name}
                  meta={[
                    formatBytes(item.size, i18n.language),
                    ...(item.width && item.height
                      ? [t('card.dimensions', { width: item.width, height: item.height })]
                      : []),
                  ]}
                  thumbnailAlt={t('card.alt', {
                    position: index + 1,
                    total: items.length,
                    name: item.name,
                  })}
                  thumbnailUrl={item.thumbnailUrl}
                  handle={handle}
                  disabled={generating}
                  onMoveBefore={() => handleMove(index, -1)}
                  onMoveAfter={() => handleMove(index, 1)}
                  onRemove={() => handleRemove(index)}
                />
              )}
            />
            <FileDropzone
              compact
              accept={IMAGE_FORMATS}
              onFiles={(files) => void handleFiles(files)}
              title={t('dropzone.compactTitle')}
              buttonLabel={t('dropzone.addMore')}
              buttonRef={pickerRef}
              disabled={generating}
            />
          </>
        )}
      </section>

      <aside className="flex flex-col gap-4 md:sticky md:top-0 md:self-start">
        <PageOptionsPanel options={options} onChange={setOptions} disabled={generating} />
        {progress ? (
          <GenerationProgress progress={progress} />
        ) : (
          <div className="flex flex-col gap-2">
            <Button
              ref={createRef}
              size="lg"
              className="w-full"
              disabled={!canCreate}
              aria-describedby={items.length === 0 ? hintId : undefined}
              onClick={() => void handleCreate()}
            >
              <FileText aria-hidden="true" />
              {t('create')}
            </Button>
            {items.length === 0 && (
              <p id={hintId} className="text-center text-xs text-muted-foreground">
                {t('createHint')}
              </p>
            )}
          </div>
        )}
      </aside>

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t('clear.title')}
        description={t('clear.description', { count: items.length })}
        confirmLabel={t('clear.confirm')}
        onConfirm={() => {
          cleared.current = true;
          list.clear();
          setRejections([]);
          announce(t('announce.cleared'));
        }}
        onCloseAutoFocus={(event) => {
          if (!cleared.current) return;
          cleared.current = false;
          event.preventDefault();
          pickerRef.current?.focus();
        }}
      />
      <ErrorDialog
        open={decodeFailures.length > 0}
        onOpenChange={(open) => {
          if (open) return;
          list.dismissFailed();
          setGenerationFailures([]);
        }}
        title={t('decodeError.title', { count: decodeFailures.length })}
        description={t('decodeError.description')}
        items={decodeFailures.map((failure) => ({
          name: failure.name,
          reason: t('decodeError.reason'),
        }))}
      />
      <ErrorDialog
        open={unexpectedError}
        onOpenChange={setUnexpectedError}
        title={t('generationError.title')}
        description={t('generationError.description')}
      />
    </div>
  );
}
