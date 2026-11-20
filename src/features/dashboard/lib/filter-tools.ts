import type { ToolDefinition } from '@/types/tool';

/** Lowercase, trimmed and without diacritics: "Imágenes " → "imagenes". */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * Returns the tools whose translated title or description contains the query, ignoring case
 * and accents. An empty or whitespace-only query returns every tool, preserving order.
 */
export function filterTools<T extends Pick<ToolDefinition, 'titleKey' | 'descriptionKey'>>(
  tools: readonly T[],
  query: string,
  translate: (key: string) => string,
): T[] {
  const needle = normalizeText(query);
  if (!needle) return [...tools];
  return tools.filter((tool) =>
    normalizeText(`${translate(tool.titleKey)} ${translate(tool.descriptionKey)}`).includes(needle),
  );
}
