const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

function getDbPath() {
  return path.join(app.getPath('userData'), 'dokan-save.db');
}

function getBackupDir() {
  const dir = path.join(app.getPath('userData'), 'backups');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function writeAtomic(filePath, data) {
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, Buffer.from(data));
  fs.renameSync(tmpPath, filePath);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 640,
    title: 'Dokan-Save — Offline Shop & Warehouse Manager',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

ipcMain.handle('dokan:read-db', async () => {
  const dbPath = getDbPath();
  if (!fs.existsSync(dbPath)) {
    return null;
  }
  const buf = fs.readFileSync(dbPath);
  return new Uint8Array(buf);
});

ipcMain.handle('dokan:write-db', async (_event, bytes) => {
  const dbPath = getDbPath();
  writeAtomic(dbPath, bytes);
  return true;
});

ipcMain.handle('dokan:save-backup', async (_event, filename, bytes) => {
  const safeName = path.basename(filename);
  const fullPath = path.join(getBackupDir(), safeName);
  writeAtomic(fullPath, bytes);
  return fullPath;
});

ipcMain.handle('dokan:get-platform', async () => {
  return process.platform;
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
