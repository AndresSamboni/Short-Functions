import type { IpcMain, IpcMainInvokeEvent } from 'electron';
import { IpcChannel } from '../preload/api';
import { isTrustedSender, UntrustedSenderError } from './ipc';

/** Minimal surface of BrowserWindow used by the window controls (unit-testable). */
export interface ControllableWindow {
  minimize(): void;
  maximize(): void;
  unmaximize(): void;
  close(): void;
  isMaximized(): boolean;
}

export interface EmittingWindow {
  on(event: 'maximize' | 'unmaximize', listener: () => void): unknown;
  webContents: { send(channel: string, ...args: unknown[]): void };
}

type InvokeEvent = Pick<IpcMainInvokeEvent, 'senderFrame' | 'sender'>;

export interface WindowControlDeps {
  devServerUrl: string | undefined;
  /** Resolves the window that owns the sender (BrowserWindow.fromWebContents in production). */
  resolveWindow(event: InvokeEvent): ControllableWindow | null;
}

export function createWindowControlHandlers(deps: WindowControlDeps) {
  const withWindow =
    <T>(channel: string, action: (window: ControllableWindow) => T) =>
    (event: InvokeEvent): T => {
      if (!isTrustedSender(event, deps.devServerUrl)) throw new UntrustedSenderError(channel);
      const window = deps.resolveWindow(event);
      if (!window) throw new UntrustedSenderError(channel);
      return action(window);
    };

  return {
    [IpcChannel.WindowMinimize]: withWindow(IpcChannel.WindowMinimize, (w) => {
      w.minimize();
    }),
    [IpcChannel.WindowToggleMaximize]: withWindow(IpcChannel.WindowToggleMaximize, (w) => {
      if (w.isMaximized()) w.unmaximize();
      else w.maximize();
      return w.isMaximized();
    }),
    [IpcChannel.WindowClose]: withWindow(IpcChannel.WindowClose, (w) => {
      w.close();
    }),
    [IpcChannel.WindowIsMaximized]: withWindow(IpcChannel.WindowIsMaximized, (w) =>
      w.isMaximized(),
    ),
  };
}

export function registerWindowControls(ipcMain: IpcMain, deps: WindowControlDeps): void {
  const handlers = createWindowControlHandlers(deps);
  for (const [channel, handler] of Object.entries(handlers)) {
    // Handlers take no arguments from the renderer; extra arguments are ignored.
    ipcMain.handle(channel, (event) => handler(event));
  }
}

/** Notifies the renderer of every maximize/unmaximize, including OS-initiated ones. */
export function forwardMaximizeEvents(window: EmittingWindow): void {
  window.on('maximize', () => window.webContents.send(IpcChannel.WindowMaximizedChanged, true));
  window.on('unmaximize', () => window.webContents.send(IpcChannel.WindowMaximizedChanged, false));
}
