import type { ReactNode } from 'react';
import type { i18n as I18n } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { HashRouter } from 'react-router';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { ToolRegistryProvider } from '@/providers/ToolRegistryProvider';
import type { ToolRegistry } from '@/types/tool';
import { AppRoutes } from './routes';

export function AppProviders({
  i18n,
  registry,
  children,
}: {
  i18n: I18n;
  registry?: ToolRegistry;
  children: ReactNode;
}) {
  return (
    <ThemeProvider>
      <I18nextProvider i18n={i18n}>
        <ToolRegistryProvider registry={registry}>
          <TooltipProvider>{children}</TooltipProvider>
        </ToolRegistryProvider>
      </I18nextProvider>
    </ThemeProvider>
  );
}

/** Hash routing works with `file://` in the packaged app. */
export function App({ i18n }: { i18n: I18n }) {
  return (
    <AppProviders i18n={i18n}>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AppProviders>
  );
}
