import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Info, ShieldCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useAppVersion } from '@/lib/use-app-version';
import { Logo } from './Logo';
import { TitleBarButton } from './TitleBarButton';

/** "About" dialog: logo, name, version and the local-processing privacy note. */
export function AboutDialog() {
  const { t } = useTranslation();
  const version = useAppVersion();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <TitleBarButton label={t('titleBar.about')} tooltipDisabled={open}>
          <Info aria-hidden="true" />
        </TitleBarButton>
      </DialogTrigger>
      <DialogContent closeLabel={t('about.close')}>
        <DialogHeader>
          <Logo className="size-16 drop-shadow-md" />
          <DialogTitle>{t('about.title')}</DialogTitle>
          <p className="text-sm font-medium text-muted-foreground" data-testid="about-version">
            {version ? t('about.version', { version }) : '…'}
          </p>
          <DialogDescription>{t('about.description')}</DialogDescription>
        </DialogHeader>
        <div className="flex gap-3 rounded-xl bg-secondary p-4 text-secondary-foreground">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold">{t('about.privacyTitle')}</p>
            <p className="text-sm">{t('about.privacy')}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
