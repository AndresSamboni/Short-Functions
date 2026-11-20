import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { useToolRegistry } from '@/providers/ToolRegistryProvider';
import { EmptySearchState } from './EmptySearchState';
import { filterTools } from './lib/filter-tools';
import { ToolCard } from './ToolCard';
import { ToolSearch } from './ToolSearch';

export function DashboardPage() {
  const { t, i18n } = useTranslation(['dashboard', 'tools']);
  const registry = useToolRegistry();
  const [query, setQuery] = useState('');
  const language = i18n.language;

  const visibleTools = useMemo(
    () => filterTools(registry, query, (key) => i18n.getFixedT(language, 'tools')(key)),
    [registry, query, i18n, language],
  );

  return (
    <div className="flex flex-col gap-10 pb-6">
      <section
        aria-labelledby="dashboard-title"
        className="relative overflow-hidden rounded-2xl border bg-linear-to-br from-hero-from to-hero-to px-8 py-10 md:px-12"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 size-64 rounded-full bg-linear-to-br from-brand-from to-brand-to opacity-25 blur-3xl"
        />
        <div className="relative flex max-w-2xl flex-col gap-3">
          <h1
            id="dashboard-title"
            tabIndex={-1}
            className="text-3xl font-extrabold tracking-tight outline-none md:text-4xl"
          >
            {t('hero.title')}
          </h1>
          <p className="text-lg text-muted-foreground">{t('hero.subtitle')}</p>
          <p className="mt-2 inline-flex w-fit items-center gap-2 rounded-full border bg-card/80 px-3 py-1.5 text-sm font-medium">
            <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
            {t('hero.privacy')}
          </p>
        </div>
      </section>

      <section aria-labelledby="tools-heading" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="tools-heading" className="text-xl font-bold tracking-tight">
            {t('toolsHeading')}
          </h2>
          <ToolSearch value={query} onChange={setQuery} />
        </div>

        <p role="status" className="sr-only">
          {query.trim() ? t('results', { count: visibleTools.length }) : ''}
        </p>

        {visibleTools.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="tool-grid">
            {visibleTools.map((tool) => (
              <li key={tool.id}>
                <ToolCard tool={tool} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptySearchState query={query} onClear={() => setQuery('')} />
        )}
      </section>
    </div>
  );
}
