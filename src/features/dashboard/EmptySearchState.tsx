import { useTranslation } from 'react-i18next';
import { SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function EmptySearchState({ query, onClear }: { query: string; onClear(): void }) {
  const { t } = useTranslation('dashboard');

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card/70 px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <h3 className="text-lg font-semibold">{t('empty.title')}</h3>
      <p className="max-w-md text-sm text-muted-foreground">
        {t('empty.description', { query: query.trim() })}
      </p>
      <Button type="button" variant="outline" onClick={onClear}>
        {t('empty.clear')}
      </Button>
    </div>
  );
}
