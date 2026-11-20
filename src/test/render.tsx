import type { ReactElement } from 'react';
import { render, type RenderResult } from '@testing-library/react';
import type { i18n as I18n } from 'i18next';
import { MemoryRouter } from 'react-router';
import { AppProviders } from '@/app/App';
import { AppRoutes } from '@/app/routes';
import { createI18n, syncDocumentLanguage } from '@/i18n';
import type { Language } from '@/lib/preferences';
import type { ToolRegistry } from '@/types/tool';

export interface RenderOptions {
  route?: string;
  language?: Language;
  registry?: ToolRegistry;
}

/** Renders `ui` inside every app provider and a memory router. */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', language = 'es', registry }: RenderOptions = {},
): RenderResult & { i18n: I18n } {
  const i18n = createI18n(language);
  syncDocumentLanguage(i18n);
  const result = render(
    <AppProviders i18n={i18n} registry={registry}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </AppProviders>,
  );
  return { ...result, i18n };
}

/** Renders the whole application (layout + generated routes). */
export function renderApp(options: RenderOptions = {}): RenderResult & { i18n: I18n } {
  return renderWithProviders(<AppRoutes />, options);
}
