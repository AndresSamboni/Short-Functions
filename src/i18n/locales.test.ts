import { describe, expect, it } from 'vitest';
import { NAMESPACES, resources } from './index';

function flatten(value: unknown, prefix = ''): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return { [prefix]: value };
  return Object.entries(value).reduce<Record<string, unknown>>(
    (acc, [key, child]) => ({ ...acc, ...flatten(child, prefix ? `${prefix}.${key}` : key) }),
    {},
  );
}

describe('locales', () => {
  it.each(NAMESPACES)('namespace "%s" has the same keys in es and en', (ns) => {
    const es = Object.keys(flatten(resources.es[ns])).sort();
    const en = Object.keys(flatten(resources.en[ns])).sort();
    expect(es).toEqual(en);
  });

  it.each(NAMESPACES)('namespace "%s" has no empty translations', (ns) => {
    for (const language of ['es', 'en'] as const) {
      for (const [key, value] of Object.entries(flatten(resources[language][ns]))) {
        expect(typeof value, `${language}:${ns}:${key}`).toBe('string');
        expect(String(value).trim(), `${language}:${ns}:${key}`).not.toBe('');
      }
    }
  });
});
