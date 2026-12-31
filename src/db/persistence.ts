export interface DesktopBridge {
  readDatabase: () => Promise<Uint8Array | null>;
  writeDatabase: (bytes: Uint8Array) => Promise<boolean>;
  saveBackupFile: (filename: string, bytes: Uint8Array) => Promise<string>;
  getPlatform: () => Promise<string>;
}

declare global {
  interface Window {
    dokanDesktop?: DesktopBridge;
  }
}

const IDB_NAME = 'dokan_save_idb';
const IDB_STORE = 'sqlite_blobs';
const IDB_KEY = 'active_db';

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

let memoryFallback: Uint8Array | null = null;

export async function loadPersistedDbBytes(): Promise<Uint8Array | null> {
  if (typeof window !== 'undefined' && window.dokanDesktop) {
    const bytes = await window.dokanDesktop.readDatabase();
    return bytes ? new Uint8Array(bytes) : null;
  }
  if (typeof indexedDB === 'undefined') {
    return memoryFallback ? new Uint8Array(memoryFallback) : null;
  }
  try {
    const db = await openIdb();
    return await new Promise<Uint8Array | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        const res = req.result;
        resolve(res instanceof Uint8Array ? res : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return memoryFallback ? new Uint8Array(memoryFallback) : null;
  }
}

export async function savePersistedDbBytes(bytes: Uint8Array): Promise<void> {
  if (typeof window !== 'undefined' && window.dokanDesktop) {
    await window.dokanDesktop.writeDatabase(bytes);
    return;
  }
  if (typeof indexedDB === 'undefined') {
    memoryFallback = new Uint8Array(bytes);
    return;
  }
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(new Uint8Array(bytes), IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    memoryFallback = new Uint8Array(bytes);
  }
}
