import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Persisted window state. `x/y/width/height` are always the normal (non-maximized) bounds. */
export interface WindowState extends Rect {
  isMaximized: boolean;
}

export const DEFAULT_SIZE = { width: 1200, height: 800 } as const;
export const MIN_SIZE = { width: 960, height: 640 } as const;

const isInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value);

/** Validates untrusted JSON. Returns `null` for anything that is not a valid state. */
export function parseWindowState(raw: unknown): WindowState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const candidate = raw as Record<string, unknown>;
  const { x, y, width, height, isMaximized } = candidate;
  if (!isInteger(x) || !isInteger(y) || !isInteger(width) || !isInteger(height)) return null;
  if (typeof isMaximized !== 'boolean') return null;
  if (width <= 0 || height <= 0) return null;
  return { x, y, width, height, isMaximized };
}

function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function clampSize(size: { width: number; height: number }, area: Rect) {
  return {
    width: Math.max(MIN_SIZE.width, Math.min(size.width, area.width)),
    height: Math.max(MIN_SIZE.height, Math.min(size.height, area.height)),
  };
}

function centerIn(size: { width: number; height: number }, area: Rect): Rect {
  return {
    ...size,
    x: Math.round(area.x + (area.width - size.width) / 2),
    y: Math.round(area.y + (area.height - size.height) / 2),
  };
}

/**
 * Computes the bounds to open the window with. Missing state → default size centered on the
 * primary display. Off-screen state (e.g. monitor removed) → saved size centered on primary.
 * Sizes are clamped to the minimum and to the work area of the target display.
 */
export function resolveWindowBounds(
  saved: WindowState | null,
  workAreas: readonly Rect[],
  primaryWorkArea: Rect,
): { bounds: Rect; isMaximized: boolean } {
  if (!saved) {
    return {
      bounds: centerIn(clampSize(DEFAULT_SIZE, primaryWorkArea), primaryWorkArea),
      isMaximized: false,
    };
  }
  const host = workAreas.find((area) => intersects(saved, area));
  if (!host) {
    return {
      bounds: centerIn(clampSize(saved, primaryWorkArea), primaryWorkArea),
      isMaximized: saved.isMaximized,
    };
  }
  const size = clampSize(saved, host);
  const x = Math.min(Math.max(saved.x, host.x), host.x + host.width - size.width);
  const y = Math.min(Math.max(saved.y, host.y), host.y + host.height - size.height);
  return { bounds: { x, y, ...size }, isMaximized: saved.isMaximized };
}

export function loadWindowState(filePath: string): WindowState | null {
  try {
    return parseWindowState(JSON.parse(readFileSync(filePath, 'utf8')));
  } catch {
    return null;
  }
}

export function saveWindowState(filePath: string, state: WindowState): void {
  try {
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, JSON.stringify(state), 'utf8');
  } catch (error) {
    console.error('Failed to save the window state', error);
  }
}

/** Minimal surface of BrowserWindow used by the tracker (keeps it unit-testable). */
export interface TrackableWindow {
  getBounds(): Rect;
  isMaximized(): boolean;
  isMinimized(): boolean;
  isFullScreen(): boolean;
  on(event: 'resize' | 'move' | 'maximize' | 'unmaximize' | 'close', listener: () => void): unknown;
}

/**
 * Keeps track of the window's normal bounds and persists them (debounced on changes,
 * immediately on close).
 */
export function trackWindowState(
  window: TrackableWindow,
  filePath: string,
  initialNormalBounds: Rect,
  save: (path: string, state: WindowState) => void = saveWindowState,
  debounceMs = 300,
): { flush(): void } {
  let normalBounds = initialNormalBounds;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const snapshot = (): WindowState => ({ ...normalBounds, isMaximized: window.isMaximized() });
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    save(filePath, snapshot());
  };
  const onChange = () => {
    if (!window.isMaximized() && !window.isMinimized() && !window.isFullScreen()) {
      normalBounds = window.getBounds();
    }
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, debounceMs);
  };

  window.on('resize', onChange);
  window.on('move', onChange);
  window.on('maximize', onChange);
  window.on('unmaximize', onChange);
  window.on('close', flush);
  return { flush };
}
