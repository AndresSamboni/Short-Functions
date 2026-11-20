import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ToolDefinition } from '@/types/tool';

const CARD_BASE =
  'group relative flex h-full w-full flex-col gap-4 rounded-2xl border bg-card p-5 text-left shadow-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60';

/**
 * Dashboard card. Available tools render as links; "coming soon" tools render as focusable
 * buttons marked `aria-disabled` so they can be read but never navigate.
 *
 * The accessible name is the card's own text in reading order (title, description, badge),
 * so it always contains the visible text (WCAG 2.5.3, axe `label-content-name-mismatch`).
 */
export function ToolCard({ tool }: { tool: ToolDefinition }) {
  const { t } = useTranslation(['tools', 'dashboard']);
  const available = tool.status === 'available';
  const Icon = tool.icon;

  const body = (
    <>
      <span
        className={cn(
          'flex size-12 items-center justify-center rounded-xl',
          available
            ? 'bg-linear-to-br from-brand-from to-brand-to text-white shadow-md'
            : 'bg-muted text-muted-foreground',
        )}
      >
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <span className="flex flex-col gap-1">
        <span data-slot="tool-title" className="text-base font-semibold text-card-foreground">
          {t(tool.titleKey, { ns: 'tools' })}
        </span>{' '}
        <span className="text-sm text-muted-foreground">
          {t(tool.descriptionKey, { ns: 'tools' })}
        </span>
      </span>
      {!available && (
        <>
          {' '}
          <Badge variant="secondary" className="absolute top-5 right-5">
            {t('comingSoon', { ns: 'dashboard' })}
          </Badge>
        </>
      )}
    </>
  );

  if (available) {
    return (
      <Link
        to={tool.route}
        data-status={tool.status}
        className={cn(
          CARD_BASE,
          'transition-all hover:border-primary/50 hover:shadow-lg motion-safe:hover:-translate-y-0.5',
        )}
      >
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-disabled="true"
      data-status={tool.status}
      onClick={(event) => event.preventDefault()}
      className={cn(CARD_BASE, 'cursor-not-allowed border-dashed bg-card/70 shadow-none')}
    >
      {body}
    </button>
  );
}
