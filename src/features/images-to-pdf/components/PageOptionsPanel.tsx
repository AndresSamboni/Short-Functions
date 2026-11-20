import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import {
  DEFAULT_FIXED_OPTIONS,
  isValidCustomMargin,
  marginMm,
  type MarginOption,
  type PageOptions,
} from '../lib/page-layout';

type FixedOptions = Extract<PageOptions, { mode: 'fixed' }>;
type MarginChoice = MarginOption['preset'];

interface PageOptionsPanelProps {
  options: PageOptions;
  onChange(options: PageOptions): void;
  disabled?: boolean;
}

/** Accepts "12", "12.5" or "12,5"; anything else is invalid (NaN). */
function parseMillimeters(text: string): number {
  const normalized = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN;
}

const OPTION_CLASS =
  'flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-3 text-sm transition-colors has-[[aria-checked=true]]:border-primary has-[[aria-checked=true]]:bg-secondary has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60';

/** Page size mode, size, orientation and margins (US4, FR-019–FR-024). */
export function PageOptionsPanel({ options, onChange, disabled = false }: PageOptionsPanelProps) {
  const { t } = useTranslation('imagesToPdf');
  const id = useId();
  const lastFixed = useRef<FixedOptions>(
    options.mode === 'fixed' ? options : DEFAULT_FIXED_OPTIONS,
  );
  const [customText, setCustomText] = useState(() =>
    options.mode === 'fixed' && options.margin.preset === 'custom'
      ? String(options.margin.mm)
      : '20',
  );

  const setFixed = (next: Partial<FixedOptions>) => {
    const fixed: FixedOptions = {
      ...(options.mode === 'fixed' ? options : lastFixed.current),
      ...next,
    };
    lastFixed.current = fixed;
    onChange(fixed);
  };

  const fixed = options.mode === 'fixed' ? options : null;
  const customMm = parseMillimeters(customText);
  const customInvalid = fixed?.margin.preset === 'custom' && !isValidCustomMargin(customMm);

  const radio = (group: string, value: string, label: string, hint?: string) => (
    <label key={value} htmlFor={`${id}-${group}-${value}`} className={OPTION_CLASS}>
      <RadioGroupItem id={`${id}-${group}-${value}`} value={value} className="mt-0.5" />
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="flex flex-col gap-5 rounded-2xl border bg-card p-5 shadow-sm"
    >
      <h2 id={`${id}-heading`} className="text-lg font-bold tracking-tight">
        {t('options.heading')}
      </h2>

      <div className="flex flex-col gap-2">
        <p id={`${id}-mode`} className="text-sm font-semibold">
          {t('options.mode')}
        </p>
        <RadioGroup
          aria-labelledby={`${id}-mode`}
          value={options.mode}
          disabled={disabled}
          className="gap-2"
          onValueChange={(value) =>
            value === 'fit' ? onChange({ mode: 'fit' }) : onChange(lastFixed.current)
          }
        >
          {radio('mode', 'fit', t('options.fit'), t('options.fitHint'))}
          {radio('mode', 'fixed', t('options.fixed'), t('options.fixedHint'))}
        </RadioGroup>
      </div>

      {fixed && (
        <>
          <div className="flex flex-col gap-2">
            <p id={`${id}-size`} className="text-sm font-semibold">
              {t('options.size')}
            </p>
            <RadioGroup
              aria-labelledby={`${id}-size`}
              value={fixed.size}
              disabled={disabled}
              className="grid-cols-2 gap-2"
              onValueChange={(value) => setFixed({ size: value as FixedOptions['size'] })}
            >
              {radio('size', 'a4', t('options.a4'))}
              {radio('size', 'letter', t('options.letter'))}
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-2">
            <p id={`${id}-orientation`} className="text-sm font-semibold">
              {t('options.orientation')}
            </p>
            <RadioGroup
              aria-labelledby={`${id}-orientation`}
              value={fixed.orientation}
              disabled={disabled}
              className="grid-cols-2 gap-2"
              onValueChange={(value) =>
                setFixed({ orientation: value as FixedOptions['orientation'] })
              }
            >
              {radio('orientation', 'portrait', t('options.portrait'))}
              {radio('orientation', 'landscape', t('options.landscape'))}
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-2">
            <p id={`${id}-margin`} className="text-sm font-semibold">
              {t('options.margin')}
            </p>
            <RadioGroup
              aria-labelledby={`${id}-margin`}
              value={fixed.margin.preset}
              disabled={disabled}
              className="gap-2"
              onValueChange={(value) => {
                const preset = value as MarginChoice;
                if (preset === 'custom') {
                  const fallback = String(marginMm(fixed.margin));
                  const text = Number.isNaN(customMm) ? fallback : customText;
                  setCustomText(text);
                  setFixed({ margin: { preset: 'custom', mm: parseMillimeters(text) } });
                } else {
                  setFixed({ margin: { preset } });
                }
              }}
            >
              {radio('margin', 'none', t('options.none'))}
              {radio('margin', 'small', t('options.small'))}
              {radio('margin', 'normal', t('options.normal'))}
              {radio('margin', 'custom', t('options.custom'))}
            </RadioGroup>
            {fixed.margin.preset === 'custom' && (
              <div className="flex flex-col gap-1.5 pt-1">
                <label htmlFor={`${id}-custom`} className="text-sm font-medium">
                  {t('options.customLabel')}
                </label>
                <Input
                  id={`${id}-custom`}
                  inputMode="decimal"
                  value={customText}
                  disabled={disabled}
                  aria-invalid={customInvalid ? true : undefined}
                  aria-describedby={customInvalid ? `${id}-custom-error` : undefined}
                  className={cn('w-32', customInvalid && 'border-destructive')}
                  onChange={(event) => {
                    setCustomText(event.target.value);
                    setFixed({
                      margin: { preset: 'custom', mm: parseMillimeters(event.target.value) },
                    });
                  }}
                />
                {customInvalid && (
                  <p id={`${id}-custom-error`} className="text-sm text-destructive">
                    {t('options.customError')}
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
