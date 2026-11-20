import { describe, expect, it } from 'vitest';
import { filterTools, normalizeText } from './filter-tools';

const texts: Record<string, string> = {
  'a.title': 'Imágenes a PDF',
  'a.description': 'Convierte imágenes en un PDF.',
  'b.title': 'Unir PDF',
  'b.description': 'Combina varios archivos.',
  'c.title': 'Comprimir',
  'c.description': 'Reduce el tamaño.',
};
const tools = ['a', 'b', 'c'].map((id) => ({
  id,
  titleKey: `${id}.title`,
  descriptionKey: `${id}.description`,
}));
const translate = (key: string) => texts[key] ?? key;
const ids = (query: string) => filterTools(tools, query, translate).map((tool) => tool.id);

describe('normalizeText', () => {
  it('lowercases, trims and strips accents', () => {
    expect(normalizeText('  Imágenes TAMAÑO ')).toBe('imagenes tamano');
  });
});

describe('filterTools', () => {
  it('returns every tool in order for empty or whitespace-only queries', () => {
    expect(ids('')).toEqual(['a', 'b', 'c']);
    expect(ids('   ')).toEqual(['a', 'b', 'c']);
  });

  it('is case-insensitive', () => {
    expect(ids('pdf')).toEqual(['a', 'b']);
    expect(ids('UNIR')).toEqual(['b']);
  });

  it('is accent-insensitive in both directions', () => {
    expect(ids('imagenes')).toEqual(['a']);
    expect(ids('tamaño')).toEqual(['c']);
    expect(ids('tamano')).toEqual(['c']);
  });

  it('matches descriptions', () => {
    expect(ids('archivos')).toEqual(['b']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(ids('xyz')).toEqual([]);
  });
});
