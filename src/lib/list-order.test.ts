import { describe, expect, it } from 'vitest';
import { moveBy, moveItem, reverseOrder, sortByName } from './list-order';

const list = ['a', 'b', 'c', 'd'] as const;

describe('moveItem', () => {
  it('moves forward and backward', () => {
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(list, 3, 1)).toEqual(['a', 'd', 'b', 'c']);
  });

  it('returns an unchanged copy for invalid or equal indexes', () => {
    const result = moveItem(list, 1, 1);
    expect(result).toEqual(list);
    expect(result).not.toBe(list);
    expect(moveItem(list, -1, 2)).toEqual(list);
    expect(moveItem(list, 0, 4)).toEqual(list);
  });
});

describe('moveBy', () => {
  it('swaps with neighbours', () => {
    expect(moveBy(list, 1, -1)).toEqual(['b', 'a', 'c', 'd']);
    expect(moveBy(list, 1, 1)).toEqual(['a', 'c', 'b', 'd']);
  });

  it('does nothing past the edges', () => {
    expect(moveBy(list, 0, -1)).toEqual(list);
    expect(moveBy(list, 3, 1)).toEqual(list);
  });
});

describe('reverseOrder', () => {
  it('inverts without mutating', () => {
    const source = [1, 2, 3];
    expect(reverseOrder(source)).toEqual([3, 2, 1]);
    expect(source).toEqual([1, 2, 3]);
  });
});

describe('sortByName', () => {
  const byName = (names: string[]) => sortByName(names, (name) => name);

  it('uses natural numeric order', () => {
    expect(byName(['img10.png', 'img2.png', 'img1.png'])).toEqual([
      'img1.png',
      'img2.png',
      'img10.png',
    ]);
  });

  it('ignores case', () => {
    expect(byName(['b.png', 'A.png', 'c.png'])).toEqual(['A.png', 'b.png', 'c.png']);
  });

  it('is stable for equal names', () => {
    const items = [
      { id: 1, name: 'x.png' },
      { id: 2, name: 'a.png' },
      { id: 3, name: 'x.png' },
    ];
    expect(sortByName(items, (item) => item.name).map((item) => item.id)).toEqual([2, 1, 3]);
  });
});
