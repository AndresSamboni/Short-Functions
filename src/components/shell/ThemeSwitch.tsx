import { useTranslation } from 'react-i18next';
import { Moon, Sun } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTheme } from '@/providers/ThemeProvider';

/** Light/dark switch. Screen readers announce "Dark theme, switch, on/off". */
export function ThemeSwitch() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const label = t('titleBar.darkTheme');

  return (
    <div className="flex items-center gap-1.5 px-2 text-muted-foreground">
      <Sun className="size-4" aria-hidden="true" />
      <Tooltip>
        <TooltipTrigger asChild>
          <Switch
            checked={theme === 'dark'}
            onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
            aria-label={label}
          />
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <Moon className="size-4" aria-hidden="true" />
    </div>
  );
}
