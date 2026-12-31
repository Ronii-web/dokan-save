const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('dokanDesktop', {
  readDatabase: () => ipcRenderer.invoke('dokan:read-db'),
  writeDatabase: (bytes) => ipcRenderer.invoke('dokan:write-db', bytes),
  saveBackupFile: (filename, bytes) => ipcRenderer.invoke('dokan:save-backup', filename, bytes),
  getPlatform: () => ipcRenderer.invoke('dokan:get-platform'),
});
