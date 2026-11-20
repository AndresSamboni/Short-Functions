import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { FileQuestion, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
        <FileQuestion className="size-8" aria-hidden="true" />
      </span>
      <h1 tabIndex={-1} className="text-3xl font-extrabold tracking-tight outline-none">
        {t('notFound.title')}
      </h1>
      <p className="max-w-md text-muted-foreground">{t('notFound.description')}</p>
      <Button asChild className="mt-2">
        <Link to="/">
          <Home aria-hidden="true" />
          {t('notFound.backHome')}
        </Link>
      </Button>
    </div>
  );
}
