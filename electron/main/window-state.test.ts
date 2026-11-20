// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  loadWindowState,
  parseWindowState,
  resolveWindowBounds,
  saveWindowState,
  trackWindowState,
  type Rect,
  type TrackableWindow,
  type WindowState,
} from './window-state';

const PRIMARY: Rect = { x: 0, y: 0, width: 1920, height: 1040 };
const SECONDARY: Rect = { x: 1920, y: 0, width: 1280, height: 984 };

describe('parseWindowState', () => {
  it('accepts a valid state', () => {
    const state = { x: 10, y: 20, width: 1000, height: 700, isMaximized: true };
    expect(parseWindowState(state)).toEqual(state);
  });

  it.each([
    null,
    'text',
    {},
    { x: 1, y: 2, width: 1000, height: 700 },
    { x: '1', y: 2, width: 1000, height: 700, isMaximized: false },
    { x: 1.5, y: 2, width: 1000, height: 700, isMaximized: false },
    { x: 1, y: 2, width: -5, height: 700, isMaximized: false },
  ])('rejects invalid input %#', (input) => {
    expect(parseWindowState(input)).toBeNull();
  });
});

describe('resolveWindowBounds', () => {
  it('uses the default size centered on the primary display when nothing is saved', () => {
    expect(resolveWindowBounds(null, [PRIMARY], PRIMARY)).toEqual({
      bounds: { x: 360, y: 120, width: 1200, height: 800 },
      isMaximized: false,
    });
  });

  it('limits the default size to small screens but never below the minimum', () => {
    const small: Rect = { x: 0, y: 0, width: 1000, height: 600 };
    const { bounds } = resolveWindowBounds(null, [small], small);
    expect(bounds.width).toBe(1000);
    expect(bounds.height).toBe(640);
  });

  it('restores a saved state that is on screen', () => {
    const saved: WindowState = { x: 100, y: 50, width: 1000, height: 700, isMaximized: true };
    expect(resolveWindowBounds(saved, [PRIMARY, SECONDARY], PRIMARY)).toEqual({
      bounds: { x: 100, y: 50, width: 1000, height: 700 },
      isMaximized: true,
    });
  });

  it('keeps a window on a secondary display', () => {
    const saved: WindowState = { x: 2000, y: 40, width: 1000, height: 700, isMaximized: false };
    expect(resolveWindowBounds(saved, [PRIMARY, SECONDARY], PRIMARY).bounds.x).toBe(2000);
  });

  it('recenters on the primary display when the saved display is gone', () => {
    const saved: WindowState = { x: 2000, y: 40, width: 1000, height: 700, isMaximized: false };
    expect(resolveWindowBounds(saved, [PRIMARY], PRIMARY).bounds).toEqual({
      x: 460,
      y: 170,
      width: 1000,
      height: 700,
    });
  });

  it('reduces sizes larger than the screen and enforces the minimum size', () => {
    const huge: WindowState = { x: 0, y: 0, width: 5000, height: 4000, isMaximized: false };
    expect(resolveWindowBounds(huge, [PRIMARY], PRIMARY).bounds).toMatchObject({
      width: 1920,
      height: 1040,
    });
    const tiny: WindowState = { x: 0, y: 0, width: 300, height: 200, isMaximized: false };
    expect(resolveWindowBounds(tiny, [PRIMARY], PRIMARY).bounds).toMatchObject({
      width: 960,
      height: 640,
    });
  });
});

describe('load/save', () => {
  let dir: string;
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('round-trips the state and ignores corrupt files', () => {
    dir = mkdtempSync(join(tmpdir(), 'sf-state-'));
    const file = join(dir, 'nested', 'window-state.json');
    expect(loadWindowState(file)).toBeNull();
    const state: WindowState = { x: 1, y: 2, width: 1000, height: 700, isMaximized: false };
    saveWindowState(file, state);
    expect(loadWindowState(file)).toEqual(state);
    writeFileSync(file, '{not json', 'utf8');
    expect(loadWindowState(file)).toBeNull();
  });
});

describe('trackWindowState', () => {
  function fakeWindow() {
    const listeners = new Map<string, () => void>();
    const state = { bounds: { x: 0, y: 0, width: 1000, height: 700 }, maximized: false };
    const window: TrackableWindow = {
      getBounds: () => state.bounds,
      isMaximized: () => state.maximized,
      isMinimized: () => false,
      isFullScreen: () => false,
      on: (event, listener) => listeners.set(event, listener),
    };
    const emit = (event: string) => listeners.get(event)?.();
    return { window, state, emit };
  }

  it('saves normal bounds on close, keeping them while maximized', () => {
    const { window, state, emit } = fakeWindow();
    const save = vi.fn();
    trackWindowState(window, 'file.json', state.bounds, save, 10_000);

    state.bounds = { x: 50, y: 60, width: 1100, height: 720 };
    emit('resize');
    state.maximized = true;
    state.bounds = { x: 0, y: 0, width: 1920, height: 1040 };
    emit('maximize');
    emit('close');

    expect(save).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledWith('file.json', {
      x: 50,
      y: 60,
      width: 1100,
      height: 720,
      isMaximized: true,
    });
  });

  it('debounces saves while the window changes', () => {
    vi.useFakeTimers();
    const { window, state, emit } = fakeWindow();
    const save = vi.fn();
    trackWindowState(window, 'file.json', state.bounds, save, 300);
    emit('move');
    emit('move');
    emit('resize');
    expect(save).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(save).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
