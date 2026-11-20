import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Route, Routes } from 'react-router';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';
import { ToolPageLayout } from '@/features/tool-layout/ToolPageLayout';
import { useToolRegistry } from '@/providers/ToolRegistryProvider';
import { isAvailableTool, type AvailableTool, type ToolRegistry } from '@/types/tool';
import { AppLayout } from './AppLayout';

function ToolLoading() {
  const { t } = useTranslation();
  return (
    <p role="status" className="text-sm text-muted-foreground">
      {t('toolLayout.loading')}
    </p>
  );
}

function ToolPage({ tool }: { tool: AvailableTool }) {
  const { component: ToolComponent } = tool;
  return (
    <ToolPageLayout tool={tool}>
      <Suspense fallback={<ToolLoading />}>
        <ToolComponent />
      </Suspense>
    </ToolPageLayout>
  );
}

/** One route per available tool. "Coming soon" tools get no route and resolve to 404. */
export function buildToolRoutes(registry: ToolRegistry) {
  return registry
    .filter(isAvailableTool)
    .map((tool) => <Route key={tool.id} path={tool.route} element={<ToolPage tool={tool} />} />);
}

/** Routes generated from the tool registry (constitution VII). */
export function AppRoutes() {
  const registry = useToolRegistry();
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        {buildToolRoutes(registry)}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
