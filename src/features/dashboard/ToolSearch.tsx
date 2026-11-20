import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { isSearchShortcut, useHotkey } from '@/lib/use-hotkey';

interface ToolSearchProps {
  value: string;
  onChange(value: string): void;
}

/** Search field for the dashboard. Ctrl+K focuses it; Esc or the clear button empties it. */
export function ToolSearch({ value, onChange }: ToolSearchProps) {
  const { t } = useTranslation('dashboard');
  const inputRef = useRef<HTMLInputElement>(null);

  const focusSearch = useCallback(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);
  useHotkey(isSearchShortcut, focusSearch);

  const clear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div className="relative w-full sm:w-80">
      <label htmlFor="tool-search" className="sr-only">
        {t('search.label')}
      </label>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        ref={inputRef}
        id="tool-search"
        type="search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder={t('search.placeholder')}
        aria-keyshortcuts="Control+K"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value) {
            event.preventDefault();
            onChange('');
          }
        }}
        className="pr-16 pl-9"
      />
      {value ? (
        <button
          type="button"
          onClick={clear}
          aria-label={t('search.clear')}
          className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      ) : (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border bg-muted px-1.5 py-0.5 font-sans text-[11px] font-medium text-muted-foreground"
        >
          {t('search.shortcut')}
        </kbd>
      )}
    </div>
  );
}
