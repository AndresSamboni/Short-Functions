import { useTranslation } from 'react-i18next';
import { useAppVersion } from '@/lib/use-app-version';

export function Footer() {
  const { t } = useTranslation();
  const version = useAppVersion();

  return (
    <footer className="py-6 text-center text-xs text-muted-foreground" data-testid="app-footer">
      {version ? t('footer.version', { version }) : t('appName')}
    </footer>
  );
}
