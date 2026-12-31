import pako from 'pako';

export interface BackupManifest {
  app: 'dokan-save';
  formatVersion: 1;
  warehouseId: string;
  warehouseName: string;
  itemCount: number;
  movementCount: number;
  sha256: string;
  createdAt: number;
  osPlatform: string;
}

interface EncryptedEnvelope {
  v: 1;
  alg: 'AES-256-GCM';
  kdf: 'PBKDF2-SHA256';
  iter: number;
  saltB64: string;
  ivB64: string;
  manifest: BackupManifest;
  cipherB64: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', toArrayBuffer(bytes));
  const arr = new Uint8Array(digest);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function deriveKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function createEncryptedBackup(
  dbBytes: Uint8Array,
  passphrase: string,
  meta: Omit<BackupManifest, 'app' | 'formatVersion' | 'sha256'>,
): Promise<{ payload: Uint8Array; manifest: BackupManifest }> {
  const cleanPass = passphrase.trim();
  if (cleanPass.length < 4) {
    throw new Error('Recovery passphrase must be at least 4 characters.');
  }

  const sha256 = await sha256Hex(dbBytes);
  const manifest: BackupManifest = {
    app: 'dokan-save',
    formatVersion: 1,
    sha256,
    ...meta,
  };

  const compressed = pako.gzip(dbBytes);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const iterations = 100000;
  const key = await deriveKey(cleanPass, salt, iterations);

  const encryptedBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    key,
    toArrayBuffer(compressed),
  );

  const envelope: EncryptedEnvelope = {
    v: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iter: iterations,
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    manifest,
    cipherB64: bytesToBase64(new Uint8Array(encryptedBuf)),
  };

  const payload = new TextEncoder().encode(JSON.stringify(envelope));
  return { payload, manifest };
}

export async function decryptAndVerifyBackup(
  payloadBytes: Uint8Array,
  passphrase: string,
): Promise<{ dbBytes: Uint8Array; manifest: BackupManifest }> {
  let envelope: EncryptedEnvelope;
  try {
    envelope = JSON.parse(new TextDecoder().decode(payloadBytes)) as EncryptedEnvelope;
  } catch {
    throw new Error('Invalid backup file format.');
  }

  if (envelope?.v !== 1 || envelope?.alg !== 'AES-256-GCM' || !envelope?.manifest) {
    throw new Error('Unsupported or corrupted Dokan-Save backup file.');
  }

  const salt = base64ToBytes(envelope.saltB64);
  const iv = base64ToBytes(envelope.ivB64);
  const cipher = base64ToBytes(envelope.cipherB64);
  const key = await deriveKey(passphrase.trim(), salt, envelope.iter || 100000);

  let decryptedBuf: ArrayBuffer;
  try {
    decryptedBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      key,
      toArrayBuffer(cipher),
    );
  } catch {
    throw new Error('Wrong recovery passphrase or corrupted encrypted backup.');
  }

  const dbBytes = pako.ungzip(new Uint8Array(decryptedBuf));
  const actualHash = await sha256Hex(dbBytes);
  if (actualHash !== envelope.manifest.sha256) {
    throw new Error('Backup checksum mismatch (SHA-256 verification failed).');
  }

  return { dbBytes, manifest: envelope.manifest };
}
