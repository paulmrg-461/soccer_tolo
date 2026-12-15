// ============================================================
//  TOLO CALLEJERO 3D — Aplicación nativa de Windows (Electron)
//  Creado por DevPaul
// ============================================================
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

const APP_NAME = 'TOLO CALLEJERO 3D';

app.setName(APP_NAME);
if (process.platform === 'win32') app.setAppUserModelId('com.devpaul.tolocallejero');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-features', 'Translate');

let mainWindow = null;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  function createWindow() {
    Menu.setApplicationMenu(null);
    mainWindow = new BrowserWindow({
      width: 1600,
      height: 900,
      minWidth: 1024,
      minHeight: 576,
      fullscreen: true,
      backgroundColor: '#070a13',
      title: APP_NAME,
      icon: path.join(__dirname, process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
        spellcheck: false,
        devTools: false,
      },
    });

    mainWindow.setMenuBarVisibility(false);
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
      mainWindow.focus();
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/i.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
    mainWindow.webContents.on('will-navigate', (event, url) => {
      if (!url.startsWith('file://')) event.preventDefault();
    });

    mainWindow.webContents.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown') return;
      if (input.key === 'F11') {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
        event.preventDefault();
      }
    });

    // Si el renderer se cuelga o se cae, recuperar la ventana automáticamente
    // (evita que en algunas PCs con GPU integrada la app quede trabada).
    let lastRecover = 0;
    const recoverWindow = () => {
      const now = Date.now();
      if (!mainWindow || now - lastRecover < 8000) return;
      lastRecover = now;
      try { mainWindow.reload(); } catch (e) { /* noop */ }
    };
    mainWindow.on('unresponsive', recoverWindow);
    mainWindow.webContents.on('render-process-gone', recoverWindow);

    mainWindow.on('closed', () => {
      mainWindow = null;
    });

    mainWindow.loadFile(path.join(__dirname, 'www', 'index.html'));
  }

  app.whenReady().then(createWindow);

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}
