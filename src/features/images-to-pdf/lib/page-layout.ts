/** Page sizing math for Images to PDF (spec 002, US4). All values in PDF points (1/72 in). */

export type PageSize = 'a4' | 'letter';
export type Orientation = 'portrait' | 'landscape';
export type MarginPreset = 'none' | 'small' | 'normal';

export type MarginOption = { preset: MarginPreset } | { preset: 'custom'; mm: number };

export type PageOptions =
  | { mode: 'fit' }
  | { mode: 'fixed'; size: PageSize; orientation: Orientation; margin: MarginOption };

export interface PageLayout {
  pageWidth: number;
  pageHeight: number;
  /** Rectangle where the upright image is drawn (origin = bottom-left of the page). */
  x: number;
  y: number;
  width: number;
  height: number;
}

export const DEFAULT_PAGE_OPTIONS: PageOptions = { mode: 'fit' };

export const DEFAULT_FIXED_OPTIONS: Extract<PageOptions, { mode: 'fixed' }> = {
  mode: 'fixed',
  size: 'a4',
  orientation: 'portrait',
  margin: { preset: 'normal' },
};

export const MARGIN_PRESETS_MM: Record<MarginPreset, number> = { none: 0, small: 10, normal: 20 };
export const MAX_CUSTOM_MARGIN_MM = 50;

/** Portrait sizes in points: A4 = 210 × 297 mm, Letter = 8.5 × 11 in. */
export const PAGE_SIZES_PT: Record<PageSize, { width: number; height: number }> = {
  a4: { width: mmToPt(210), height: mmToPt(297) },
  letter: { width: 612, height: 792 },
};

export function mmToPt(mm: number): number {
  return (mm * 72) / 25.4;
}

export function isValidCustomMargin(mm: number): boolean {
  return Number.isFinite(mm) && mm >= 0 && mm <= MAX_CUSTOM_MARGIN_MM;
}

export function marginMm(margin: MarginOption): number {
  return margin.preset === 'custom' ? margin.mm : MARGIN_PRESETS_MM[margin.preset];
}

/** Options are valid unless a custom margin is out of range (FR-023). */
export function arePageOptionsValid(options: PageOptions): boolean {
  return options.mode === 'fit' || isValidCustomMargin(marginMm(options.margin));
}

/**
 * Computes the page size and the image rectangle for an upright image of `imageWidth` ×
 * `imageHeight` pixels. Fit: 1 px = 1 pt, no margins. Fixed: images larger than the printable
 * area shrink proportionally, smaller ones keep their size; always centered (FR-020–FR-022).
 */
export function computePageLayout(
  imageWidth: number,
  imageHeight: number,
  options: PageOptions,
): PageLayout {
  if (options.mode === 'fit') {
    return {
      pageWidth: imageWidth,
      pageHeight: imageHeight,
      x: 0,
      y: 0,
      width: imageWidth,
      height: imageHeight,
    };
  }

  const portrait = PAGE_SIZES_PT[options.size];
  const landscape = options.orientation === 'landscape';
  const pageWidth = landscape ? portrait.height : portrait.width;
  const pageHeight = landscape ? portrait.width : portrait.height;
  const margin = mmToPt(marginMm(options.margin));
  const availableWidth = Math.max(0, pageWidth - 2 * margin);
  const availableHeight = Math.max(0, pageHeight - 2 * margin);

  const scale = Math.min(1, availableWidth / imageWidth, availableHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    pageWidth,
    pageHeight,
    x: (pageWidth - width) / 2,
    y: (pageHeight - height) / 2,
    width,
    height,
  };
}
