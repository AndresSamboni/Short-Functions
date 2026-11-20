import i18next, { type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { detectLanguage, FALLBACK_LANGUAGE } from '@/lib/detect-language';
import { readLanguage, type Language } from '@/lib/preferences';
import enCommon from './locales/en/common.json';
import enDashboard from './locales/en/dashboard.json';
import enFiles from './locales/en/files.json';
import enImagesToPdf from './locales/en/images-to-pdf.json';
import enTools from './locales/en/tools.json';
import esCommon from './locales/es/common.json';
import esDashboard from './locales/es/dashboard.json';
import esFiles from './locales/es/files.json';
import esImagesToPdf from './locales/es/images-to-pdf.json';
import esTools from './locales/es/tools.json';

/** `files`: shared file components; `imagesToPdf`: the Images to PDF tool (spec 002). */
export const NAMESPACES = ['common', 'dashboard', 'tools', 'files', 'imagesToPdf'] as const;
export const SUPPORTED_LANGUAGES: readonly Language[] = ['es', 'en'];

/** All translations are bundled: no network access is ever needed (constitution II). */
export const resources = {
  es: {
    common: esCommon,
    dashboard: esDashboard,
    tools: esTools,
    files: esFiles,
    imagesToPdf: esImagesToPdf,
  },
  en: {
    common: enCommon,
    dashboard: enDashboard,
    tools: enTools,
    files: enFiles,
    imagesToPdf: enImagesToPdf,
  },
} as const;

/** Creates an initialized, synchronous i18next instance. */
export function createI18n(language: Language): i18n {
  const instance = i18next.createInstance();
  void instance.use(initReactI18next).init({
    resources,
    lng: language,
    fallbackLng: FALLBACK_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    ns: [...NAMESPACES],
    defaultNS: 'common',
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return instance;
}

/** Saved choice first, then the operating-system language, then Spanish. */
export function resolveInitialLanguage(): Language {
  return readLanguage() ?? detectLanguage(navigator.language);
}

/** Keeps `<html lang>` in sync with the active language (WCAG 3.1.1). */
export function syncDocumentLanguage(instance: i18n): () => void {
  const apply = (language: string) => {
    document.documentElement.lang = language;
  };
  apply(instance.language);
  instance.on('languageChanged', apply);
  return () => instance.off('languageChanged', apply);
}
