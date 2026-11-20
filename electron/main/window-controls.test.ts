// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { IpcChannel } from '../preload/api';
import { UntrustedSenderError } from './ipc';
import {
  createWindowControlHandlers,
  forwardMaximizeEvents,
  type ControllableWindow,
  type EmittingWindow,
} from './window-controls';

type HandlerEvent = Parameters<
  ReturnType<typeof createWindowControlHandlers>[typeof IpcChannel.WindowMinimize]
>[0];

const trusted = { senderFrame: { url: 'file:///app/index.html' } } as unknown as HandlerEvent;
const untrusted = { senderFrame: { url: 'https://evil.example' } } as unknown as HandlerEvent;

function fakeWindow(maximized = false): ControllableWindow & { maximized: boolean } {
  const window = {
    maximized,
    minimize: vi.fn(),
    close: vi.fn(),
    maximize: vi.fn(() => {
      window.maximized = true;
    }),
    unmaximize: vi.fn(() => {
      window.maximized = false;
    }),
    isMaximized: () => window.maximized,
  };
  return window;
}

describe('window control handlers', () => {
  it('minimize and close act on the sender window', () => {
    const window = fakeWindow();
    const handlers = createWindowControlHandlers({
      devServerUrl: undefined,
      resolveWindow: () => window,
    });
    handlers[IpcChannel.WindowMinimize](trusted);
    handlers[IpcChannel.WindowClose](trusted);
    expect(window.minimize).toHaveBeenCalledOnce();
    expect(window.close).toHaveBeenCalledOnce();
  });

  it('toggleMaximize alternates and returns the new state', () => {
    const window = fakeWindow();
    const handlers = createWindowControlHandlers({
      devServerUrl: undefined,
      resolveWindow: () => window,
    });
    expect(handlers[IpcChannel.WindowToggleMaximize](trusted)).toBe(true);
    expect(handlers[IpcChannel.WindowIsMaximized](trusted)).toBe(true);
    expect(handlers[IpcChannel.WindowToggleMaximize](trusted)).toBe(false);
    expect(window.unmaximize).toHaveBeenCalledOnce();
  });

  it('rejects untrusted senders and unknown windows', () => {
    const window = fakeWindow();
    const handlers = createWindowControlHandlers({
      devServerUrl: undefined,
      resolveWindow: () => window,
    });
    expect(() => handlers[IpcChannel.WindowClose](untrusted)).toThrow(UntrustedSenderError);
    expect(window.close).not.toHaveBeenCalled();

    const orphan = createWindowControlHandlers({
      devServerUrl: undefined,
      resolveWindow: () => null,
    });
    expect(() => orphan[IpcChannel.WindowMinimize](trusted)).toThrow(UntrustedSenderError);
  });
});

describe('forwardMaximizeEvents', () => {
  it('sends the maximized state on maximize and unmaximize', () => {
    const listeners = new Map<string, () => void>();
    const send = vi.fn();
    const window: EmittingWindow = {
      on: (event, listener) => listeners.set(event, listener),
      webContents: { send },
    };
    forwardMaximizeEvents(window);
    listeners.get('maximize')?.();
    listeners.get('unmaximize')?.();
    expect(send).toHaveBeenNthCalledWith(1, IpcChannel.WindowMaximizedChanged, true);
    expect(send).toHaveBeenNthCalledWith(2, IpcChannel.WindowMaximizedChanged, false);
  });
});
