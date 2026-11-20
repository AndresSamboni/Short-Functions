import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AboutDialog } from './AboutDialog';
import { LanguageToggle } from './LanguageToggle';
import { Logo } from './Logo';
import { ThemeSwitch } from './ThemeSwitch';
import { WindowControls } from './WindowControls';

/**
 * Custom title bar for the frameless window. The empty area is a drag region (double-click
 * toggles maximize natively on Windows); every interactive element opts out of dragging.
 */
export function TitleBar() {
  const { t } = useTranslation();

  return (
    <header className="flex h-11 shrink-0 items-center border-b bg-titlebar backdrop-blur-md app-drag">
      <Link
        to="/"
        aria-label={t('titleBar.home')}
        className="ml-2 flex items-center gap-2 rounded-md px-2 py-1 app-no-drag outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/60"
      >
        <Logo className="size-6" />
        <span className="text-sm font-bold tracking-tight">{t('appName')}</span>
      </Link>
      <div className="flex-1 self-stretch" data-testid="titlebar-drag-region" />
      <div className="flex h-full items-center gap-0.5 pr-1 app-no-drag">
        <ThemeSwitch />
        <LanguageToggle />
        <AboutDialog />
      </div>
      <div className="ml-1 h-full border-l app-no-drag">
        <WindowControls />
      </div>
    </header>
  );
}
