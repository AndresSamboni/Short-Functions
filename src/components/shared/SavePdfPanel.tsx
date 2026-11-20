import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import type { SaveFailureReason } from '../../../electron/preload/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ensurePdfExtension, validateFileName } from '@/lib/file-name';
import { ErrorDialog } from './ErrorDialog';

interface SavePdfPanelProps {
  data: Uint8Array;
  defaultName: string;
  /** Called after the file was written; the success toast is already shown. */
  onSaved(fileName: string): void;
}

/** Editable output name + "Download" through the native "Save as" dialog (FR-032–FR-036). */
export function SavePdfPanel({ data, defaultName, onSaved }: SavePdfPanelProps) {
  const { t } = useTranslation('files');
  const [name, setName] = useState(defaultName);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<SaveFailureReason | null>(null);
  const inputId = useId();
  const messageId = useId();
  const error = validateFileName(name);

  const save = async () => {
    if (error || saving) return;
    setSaving(true);
    try {
      const result = await window.shortFunctions.files.savePdf({
        fileName: ensurePdfExtension(name),
        data,
      });
      if (result.status === 'saved') {
        toast.success(t('save.saved', { name: result.fileName }));
        onSaved(result.fileName);
        return;
      }
      if (result.status === 'failed') setFailure(result.reason);
    } catch {
      setFailure('unknown');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-sm font-semibold">
          {t('save.fileName')}
        </label>
        <Input
          id={inputId}
          value={name}
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={messageId}
          disabled={saving}
          onChange={(event) => setName(event.target.value)}
        />
        <p
          id={messageId}
          className={error ? 'text-sm text-destructive' : 'text-xs text-muted-foreground'}
        >
          {error ? t(`save.errors.${error}`) : t('save.hint')}
        </p>
      </div>
      <Button type="submit" size="lg" disabled={Boolean(error) || saving}>
        {saving ? (
          <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : (
          <Download aria-hidden="true" />
        )}
        {saving ? t('save.saving') : t('save.download')}
      </Button>
      <ErrorDialog
        open={failure !== null}
        onOpenChange={(open) => {
          if (!open) setFailure(null);
        }}
        title={t('save.failedTitle')}
        description={failure ? t(`save.failed.${failure}`) : ''}
      />
    </form>
  );
}
