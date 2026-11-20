import { useTranslation } from 'react-i18next';
import { ArrowDownAZ, ArrowUpDown, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface ImageListToolbarProps {
  headingId: string;
  count: number;
  disabled: boolean;
  onReverse(): void;
  onSortByName(): void;
  onClearAll(): void;
}

/** List heading with the image count and the list-wide actions (FR-011). */
export function ImageListToolbar({
  headingId,
  count,
  disabled,
  onReverse,
  onSortByName,
  onClearAll,
}: ImageListToolbarProps) {
  const { t } = useTranslation('imagesToPdf');
  const canOrder = !disabled && count >= 2;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id={headingId} className="flex items-center gap-2 text-lg font-bold tracking-tight">
        {t('list.heading')}
        <Badge variant="secondary" data-testid="image-count">
          {t('list.count', { count })}
        </Badge>
      </h2>
      <div role="group" aria-label={t('list.actions')} className="flex flex-wrap gap-1">
        <Button variant="ghost" size="sm" disabled={!canOrder} onClick={onReverse}>
          <ArrowUpDown aria-hidden="true" />
          {t('list.reverse')}
        </Button>
        <Button variant="ghost" size="sm" disabled={!canOrder} onClick={onSortByName}>
          <ArrowDownAZ aria-hidden="true" />
          {t('list.sortByName')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={onClearAll}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 aria-hidden="true" />
          {t('list.clearAll')}
        </Button>
      </div>
    </div>
  );
}
