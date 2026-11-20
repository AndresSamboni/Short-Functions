import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { app, BrowserWindow, dialog, ipcMain, Menu, screen, session } from 'electron';
import icon from '../../build/icon.png?asset';
import { IpcChannel } from '../preload/api';
import { registerIpcHandlers } from './ipc';
import { createSavePdfHandler } from './save-file';
import { hardenSession, hardenWindow, secureWebPreferences } from './security';
import { forwardMaximizeEvents, registerWindowControls } from './window-controls';
import { loadWindowState, MIN_SIZE, resolveWindowBounds, trackWindowState } from './window-state';

/** Set by electron-vite only in development. Ignored in packaged builds. */
const devServerUrl = app.isPackaged ? undefined : process.env['ELECTRON_RENDERER_URL'];

let mainWindow: BrowserWindow | null = null;

function createMainWindow(): BrowserWindow {
  const stateFile = join(app.getPath('userData'), 'window-state.json');
  const { bounds, isMaximized } = resolveWindowBounds(
    loadWindowState(stateFile),
    screen.getAllDisplays().map((display) => display.workArea),
    screen.getPrimaryDisplay().workArea,
  );

  const window = new BrowserWindow({
    ...bounds,
    title: 'Short Functions',
    icon,
    frame: false,
    minWidth: MIN_SIZE.width,
    minHeight: MIN_SIZE.height,
    show: false,
    webPreferences: secureWebPreferences(join(__dirname, '../preload/index.js')),
  });

  hardenWindow(window, devServerUrl);
  forwardMaximizeEvents(window);
  trackWindowState(window, stateFile, bounds);

  window.once('ready-to-show', () => {
    if (isMaximized) window.maximize();
    window.show();
  });
  window.on('closed', () => {
    mainWindow = null;
  });

  if (devServerUrl) {
    void window.loadURL(devServerUrl);
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'));
  }
  return window;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  void app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    hardenSession(session.defaultSession, devServerUrl);
    registerIpcHandlers(ipcMain, { getVersion: () => app.getVersion(), devServerUrl });
    registerWindowControls(ipcMain, {
      devServerUrl,
      resolveWindow: (event) => BrowserWindow.fromWebContents(event.sender),
    });
    ipcMain.handle(
      IpcChannel.FileSavePdf,
      createSavePdfHandler({
        devServerUrl,
        resolveWindow: (event) => BrowserWindow.fromWebContents(event.sender),
        // Looked up on every call so E2E tests can stub the native dialog.
        showSaveDialog: (window, options) => dialog.showSaveDialog(window, options),
        writeFile: (path, data) => writeFile(path, data),
      }),
    );
    mainWindow = createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) mainWindow = createMainWindow();
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
