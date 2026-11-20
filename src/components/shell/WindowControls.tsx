import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy, Minus, Square, X } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

function ControlButton({
  label,
  onClick,
  danger = false,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={onClick}
          className={cn(
            'inline-flex h-full w-12 items-center justify-center text-foreground transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:ring-inset',
            danger
              ? 'hover:bg-red-600 hover:text-white focus-visible:bg-red-600 focus-visible:text-white'
              : 'hover:bg-muted',
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Minimize, maximize/restore and close buttons for the frameless window. */
export function WindowControls() {
  const { t } = useTranslation();
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    let active = true;
    const api = window.shortFunctions.window;
    api
      .isMaximized()
      .then((value) => {
        if (active) setIsMaximized(value);
      })
      .catch((error: unknown) => console.error('Failed to read the window state', error));
    const unsubscribe = api.onMaximizedChange(setIsMaximized);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const toggleMaximize = () => {
    window.shortFunctions.window
      .toggleMaximize()
      .then(setIsMaximized)
      .catch((error: unknown) => console.error('Failed to toggle maximize', error));
  };

  return (
    <div className="flex h-full items-stretch">
      <ControlButton
        label={t('titleBar.minimize')}
        onClick={() => void window.shortFunctions.window.minimize()}
      >
        <Minus className="size-4" aria-hidden="true" />
      </ControlButton>
      <ControlButton
        label={isMaximized ? t('titleBar.restore') : t('titleBar.maximize')}
        onClick={toggleMaximize}
      >
        {isMaximized ? (
          <Copy className="size-3.5 -scale-x-100" aria-hidden="true" data-icon="restore" />
        ) : (
          <Square className="size-3.5" aria-hidden="true" data-icon="maximize" />
        )}
      </ControlButton>
      <ControlButton
        label={t('titleBar.close')}
        onClick={() => void window.shortFunctions.window.close()}
        danger
      >
        <X className="size-4" aria-hidden="true" />
      </ControlButton>
    </div>
  );
}
