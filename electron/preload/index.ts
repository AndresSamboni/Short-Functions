import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import { IpcChannel, type SavePdfResult, type ShortFunctionsApi } from './api';

const api: ShortFunctionsApi = {
  app: {
    getVersion: () => ipcRenderer.invoke(IpcChannel.AppGetVersion) as Promise<string>,
  },
  window: {
    minimize: () => ipcRenderer.invoke(IpcChannel.WindowMinimize) as Promise<void>,
    toggleMaximize: () => ipcRenderer.invoke(IpcChannel.WindowToggleMaximize) as Promise<boolean>,
    close: () => ipcRenderer.invoke(IpcChannel.WindowClose) as Promise<void>,
    isMaximized: () => ipcRenderer.invoke(IpcChannel.WindowIsMaximized) as Promise<boolean>,
    onMaximizedChange: (callback) => {
      const listener = (_event: IpcRendererEvent, isMaximized: unknown) => {
        if (typeof isMaximized === 'boolean') callback(isMaximized);
      };
      ipcRenderer.on(IpcChannel.WindowMaximizedChanged, listener);
      return () => {
        ipcRenderer.removeListener(IpcChannel.WindowMaximizedChanged, listener);
      };
    },
  },
  files: {
    savePdf: ({ fileName, data }) =>
      ipcRenderer.invoke(IpcChannel.FileSavePdf, { fileName, data }) as Promise<SavePdfResult>,
  },
};

contextBridge.exposeInMainWorld('shortFunctions', api);
