import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * Runs axe against an Electron window. Legacy mode is required because Electron does not
 * allow Playwright to open the extra blank page that axe uses for cross-frame results.
 */
export type AxeViolations = Awaited<ReturnType<AxeBuilder['analyze']>>['violations'];

export async function scanAccessibility(page: Page): Promise<AxeViolations> {
  const results = await new AxeBuilder({ page }).setLegacyMode(true).analyze();
  return results.violations;
}
