import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import { App } from '@/app/App';
import { createI18n, resolveInitialLanguage, syncDocumentLanguage } from '@/i18n';
import '@/styles/globals.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

const i18n = createI18n(resolveInitialLanguage());
syncDocumentLanguage(i18n);

createRoot(container).render(
  <StrictMode>
    <App i18n={i18n} />
  </StrictMode>,
);
