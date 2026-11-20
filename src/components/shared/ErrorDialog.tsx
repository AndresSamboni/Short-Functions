import { useTranslation } from 'react-i18next';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useRestoreFocus } from './use-restore-focus';

export interface ErrorDialogItem {
  name: string;
  reason: string;
}

interface ErrorDialogProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  description: string;
  /** Affected files, each with a translated reason. */
  items?: readonly ErrorDialogItem[];
}

/** Blocking error modal that names the affected files (AGENTS.md §6 "Feedback"). */
export function ErrorDialog({
  open,
  onOpenChange,
  title,
  description,
  items = [],
}: ErrorDialogProps) {
  const { t } = useTranslation('files');
  const focus = useRestoreFocus();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t('dialog.close')}
        onOpenAutoFocus={focus.onOpenAutoFocus}
        onCloseAutoFocus={focus.onCloseAutoFocus}
      >
        <DialogHeader>
          <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <CircleAlert className="size-6" aria-hidden="true" />
          </span>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {items.length > 0 && (
          <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-lg bg-muted p-3 text-sm">
            {items.map((item, index) => (
              <li key={`${item.name}-${index}`} className="break-all">
                <span className="font-semibold">{item.name}</span>
                <span className="text-muted-foreground"> — {item.reason}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex justify-end">
          <DialogClose asChild>
            <Button>{t('dialog.ok')}</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
