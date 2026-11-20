/** Pure, immutable helpers to reorder lists (shared by every tool with a sortable list). */

/** Moves the element at `from` to index `to`. Out-of-range indexes return a copy unchanged. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const result = [...list];
  if (from < 0 || from >= list.length || to < 0 || to >= list.length || from === to) return result;
  const [item] = result.splice(from, 1) as [T];
  result.splice(to, 0, item);
  return result;
}

/** Moves the element at `index` by `delta` positions (e.g. -1 = before, +1 = after). */
export function moveBy<T>(list: readonly T[], index: number, delta: number): T[] {
  return moveItem(list, index, index + delta);
}

export function reverseOrder<T>(list: readonly T[]): T[] {
  return [...list].reverse();
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/**
 * Sorts by name in ascending natural order ("img2" before "img10"), ignoring case and accents.
 * The sort is stable: elements with the same name keep their relative order.
 */
export function sortByName<T>(list: readonly T[], getName: (item: T) => string): T[] {
  return [...list].sort((a, b) => collator.compare(getName(a), getName(b)));
}
