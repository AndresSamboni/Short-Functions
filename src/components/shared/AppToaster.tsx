import { useTranslation } from 'react-i18next';
import { Toaster } from 'sonner';
import { useTheme } from '@/providers/ThemeProvider';

/** Toast notifications (success, notices) themed with the app (mounted once in AppLayout). */
export function AppToaster() {
  const { t } = useTranslation('files');
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      containerAriaLabel={t('toaster')}
      toastOptions={{ className: 'font-sans' }}
    />
  );
}
