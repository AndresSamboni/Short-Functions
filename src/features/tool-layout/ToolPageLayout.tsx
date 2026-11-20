import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import type { ToolDefinition } from '@/types/tool';

/** Common layout of every tool page: back button, breadcrumb and tool header. */
export function ToolPageLayout({ tool, children }: { tool: ToolDefinition; children: ReactNode }) {
  const { t } = useTranslation(['common', 'tools']);
  const title = t(tool.titleKey, { ns: 'tools' });
  const Icon = tool.icon;

  return (
    <div className="flex flex-col gap-6 pb-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/">
            <ArrowLeft aria-hidden="true" />
            {t('toolLayout.backHome')}
          </Link>
        </Button>
        <Breadcrumb aria-label={t('toolLayout.breadcrumb')}>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/">{t('toolLayout.home')}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-brand-from to-brand-to text-white shadow-md">
          <Icon className="size-7" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h1
            tabIndex={-1}
            className="text-2xl font-extrabold tracking-tight outline-none md:text-3xl"
          >
            {title}
          </h1>
          <p className="text-muted-foreground">{t(tool.descriptionKey, { ns: 'tools' })}</p>
        </div>
      </div>

      <div>{children}</div>
    </div>
  );
}
