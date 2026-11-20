import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import { writeLanguage, type Language } from '@/lib/preferences';
import { TitleBarButton } from './TitleBarButton';

/** Compact ES/EN toggle. Shows the current language; the label announces the target. */
export function LanguageToggle() {
  const { t, i18n } = useTranslation();
  const current: Language = i18n.language === 'en' ? 'en' : 'es';
  const next: Language = current === 'es' ? 'en' : 'es';
  const code = current.toUpperCase();

  const toggle = () => {
    writeLanguage(next);
    void i18n.changeLanguage(next);
  };

  return (
    <TitleBarButton
      label={t('titleBar.language', { current: code })}
      tooltip={t('titleBar.languageTooltip')}
      onClick={toggle}
      className="px-2.5 text-xs font-bold tracking-wide"
    >
      <Languages aria-hidden="true" />
      {code}
    </TitleBarButton>
  );
}
