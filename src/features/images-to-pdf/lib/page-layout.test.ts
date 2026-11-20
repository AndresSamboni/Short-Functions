import { describe, expect, it } from 'vitest';
import {
  arePageOptionsValid,
  computePageLayout,
  mmToPt,
  PAGE_SIZES_PT,
  type PageOptions,
} from './page-layout';

const fixed = (overrides: Partial<Extract<PageOptions, { mode: 'fixed' }>> = {}): PageOptions => ({
  mode: 'fixed',
  size: 'a4',
  orientation: 'portrait',
  margin: { preset: 'normal' },
  ...overrides,
});

describe('page sizes', () => {
  it('uses A4 and Letter dimensions in points', () => {
    expect(PAGE_SIZES_PT.a4.width).toBeCloseTo(595.28, 2);
    expect(PAGE_SIZES_PT.a4.height).toBeCloseTo(841.89, 2);
    expect(PAGE_SIZES_PT.letter).toEqual({ width: 612, height: 792 });
    expect(mmToPt(25.4)).toBe(72);
  });
});

describe('computePageLayout — fit to image', () => {
  it('makes the page exactly the image size, without margins', () => {
    expect(computePageLayout(1920, 1080, { mode: 'fit' })).toEqual({
      pageWidth: 1920,
      pageHeight: 1080,
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
    });
  });
});

describe('computePageLayout — fixed size', () => {
  it('keeps small images at their original size, centered', () => {
    const layout = computePageLayout(100, 50, fixed());
    expect(layout.width).toBe(100);
    expect(layout.height).toBe(50);
    expect(layout.x).toBeCloseTo((595.28 - 100) / 2, 2);
    expect(layout.y).toBeCloseTo((841.89 - 50) / 2, 2);
  });

  it('scales large images down proportionally to the printable area', () => {
    const layout = computePageLayout(4000, 2000, fixed({ margin: { preset: 'normal' } }));
    const available = 595.28 - 2 * mmToPt(20);
    expect(layout.width).toBeCloseTo(available, 2);
    expect(layout.height).toBeCloseTo(available / 2, 2);
    expect(layout.x).toBeCloseTo(mmToPt(20), 2);
  });

  it('limits by height when the image is tall', () => {
    const layout = computePageLayout(1000, 5000, fixed({ margin: { preset: 'none' } }));
    expect(layout.height).toBeCloseTo(841.89, 2);
    expect(layout.width).toBeCloseTo(841.89 / 5, 2);
    expect(layout.y).toBeCloseTo(0, 5);
  });

  it('swaps width and height in landscape', () => {
    const layout = computePageLayout(10, 10, fixed({ size: 'letter', orientation: 'landscape' }));
    expect(layout.pageWidth).toBe(792);
    expect(layout.pageHeight).toBe(612);
  });

  it('applies presets and custom margins', () => {
    const big = 10_000;
    const small = computePageLayout(
      big,
      big,
      fixed({ size: 'letter', margin: { preset: 'small' } }),
    );
    expect(small.width).toBeCloseTo(612 - 2 * mmToPt(10), 2);
    const custom = computePageLayout(
      big,
      big,
      fixed({ size: 'letter', margin: { preset: 'custom', mm: 12.5 } }),
    );
    expect(custom.width).toBeCloseTo(612 - 2 * mmToPt(12.5), 2);
  });
});

describe('arePageOptionsValid', () => {
  it('validates the custom margin range 0–50 mm', () => {
    expect(arePageOptionsValid({ mode: 'fit' })).toBe(true);
    expect(arePageOptionsValid(fixed({ margin: { preset: 'custom', mm: 0 } }))).toBe(true);
    expect(arePageOptionsValid(fixed({ margin: { preset: 'custom', mm: 50 } }))).toBe(true);
    expect(arePageOptionsValid(fixed({ margin: { preset: 'custom', mm: 50.1 } }))).toBe(false);
    expect(arePageOptionsValid(fixed({ margin: { preset: 'custom', mm: -1 } }))).toBe(false);
    expect(arePageOptionsValid(fixed({ margin: { preset: 'custom', mm: Number.NaN } }))).toBe(
      false,
    );
  });
});
