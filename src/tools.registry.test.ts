import { describe, expect, it } from 'vitest';
import { createI18n } from '@/i18n';
import { toolsRegistry } from './tools.registry';

describe('tools registry', () => {
  it('lists the six tools in dashboard order', () => {
    expect(toolsRegistry.map((tool) => tool.id)).toEqual([
      'images-to-pdf',
      'merge-pdf',
      'split-pdf',
      'compress-pdf',
      'pdf-to-images',
      'organize-pages',
    ]);
  });

  it('has unique kebab-case ids', () => {
    const ids = toolsRegistry.map((tool) => tool.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('derives each route from the id', () => {
    for (const tool of toolsRegistry) expect(tool.route).toBe(`/tools/${tool.id}`);
  });

  it.each(['es', 'en'] as const)('has translations for every tool in %s', (language) => {
    const i18n = createI18n(language);
    for (const tool of toolsRegistry) {
      expect(i18n.exists(tool.titleKey, { ns: 'tools' }), tool.titleKey).toBe(true);
      expect(i18n.exists(tool.descriptionKey, { ns: 'tools' }), tool.descriptionKey).toBe(true);
    }
  });

  it('declares accepted file types with dotted extensions', () => {
    for (const tool of toolsRegistry) {
      expect(tool.acceptedTypes.length).toBeGreaterThan(0);
      for (const type of tool.acceptedTypes) {
        for (const ext of type.extensions) expect(ext).toMatch(/^\.[a-z0-9]+$/);
      }
    }
  });

  it('marks only implemented tools as available', () => {
    expect(
      toolsRegistry.filter((tool) => tool.status === 'available').map((tool) => tool.id),
    ).toEqual(['images-to-pdf']);
  });
});
