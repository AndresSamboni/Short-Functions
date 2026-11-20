import type { IpcMain, IpcMainInvokeEvent } from 'electron';
import { IpcChannel } from '../preload/api';
import { isAppUrl } from './security';

export class UntrustedSenderError extends Error {
  constructor(channel: string) {
    super(`Rejected IPC call on "${channel}" from an untrusted sender.`);
    this.name = 'UntrustedSenderError';
  }
}

/** Only frames that render the app's own content may call the bridge. */
export function isTrustedSender(
  event: Pick<IpcMainInvokeEvent, 'senderFrame'>,
  devServerUrl: string | undefined,
): boolean {
  const url = event.senderFrame?.url;
  return typeof url === 'string' && isAppUrl(url, devServerUrl);
}

export function createGetVersionHandler(
  getVersion: () => string,
  devServerUrl: string | undefined,
) {
  return (event: Pick<IpcMainInvokeEvent, 'senderFrame'>): string => {
    if (!isTrustedSender(event, devServerUrl)) {
      throw new UntrustedSenderError(IpcChannel.AppGetVersion);
    }
    return getVersion();
  };
}

export function registerIpcHandlers(
  ipcMain: IpcMain,
  deps: { getVersion: () => string; devServerUrl: string | undefined },
): void {
  ipcMain.handle(
    IpcChannel.AppGetVersion,
    createGetVersionHandler(deps.getVersion, deps.devServerUrl),
  );
}
