import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { WarehouseRepository } from '../db/repository';
import { createEncryptedBackup, decryptAndVerifyBackup } from './cryptoBackup';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface CloudBackupRecord {
  id: string;
  user_id: string;
  warehouse_id: string;
  storage_path: string;
  sha256_hash: string;
  size_bytes: number;
  schema_version: number;
  item_count: number;
  movement_count: number;
  device_name: string | null;
  os_platform: string | null;
  created_at: string;
}

const CONFIG_KEY = 'dokan_save_supabase_config';
const BUCKET_NAME = 'dokan-save-backups';
const RETENTION_COUNT = 30;

export function getSavedSupabaseConfig(): SupabaseConfig | null {
  const envUrl = import.meta.env?.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (envUrl && envKey) {
    return { url: envUrl.trim(), anonKey: envKey.trim() };
  }
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseConfig;
    if (parsed.url && parsed.anonKey) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveSupabaseConfig(config: SupabaseConfig | null): void {
  if (typeof localStorage === 'undefined') return;
  if (!config || !config.url.trim() || !config.anonKey.trim()) {
    localStorage.removeItem(CONFIG_KEY);
    return;
  }
  localStorage.setItem(
    CONFIG_KEY,
    JSON.stringify({ url: config.url.trim(), anonKey: config.anonKey.trim() }),
  );
}

let cachedKey = '';
let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSavedSupabaseConfig();
  if (!cfg) return null;
  const key = `${cfg.url}|${cfg.anonKey}`;
  if (!cachedClient || cachedKey !== key) {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    cachedKey = key;
  }
  return cachedClient;
}

export async function getCurrentCloudUser(): Promise<User | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getUser();
  return data.user ?? null;
}

export function shouldRunDailyBackup(lastSuccessTs: number | null, now = Date.now()): boolean {
  if (!lastSuccessTs) return true;
  return now - lastSuccessTs >= 24 * 60 * 60 * 1000;
}

export async function uploadDailyCloudBackup(
  repo: WarehouseRepository,
  passphrase: string,
): Promise<CloudBackupRecord> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase cloud backup is not configured yet.');
  const user = await getCurrentCloudUser();
  if (!user) throw new Error('Please sign in to your cloud backup account first.');

  const profile = repo.getProfile();
  const counts = repo.getSummaryCounts();
  const dbBytes = repo.engine.exportBytes();
  const osPlatform =
    typeof navigator !== 'undefined' ? navigator.platform || 'web' : 'unknown';

  const { payload, manifest } = await createEncryptedBackup(dbBytes, passphrase, {
    warehouseId: profile.id,
    warehouseName: profile.name,
    itemCount: counts.items,
    movementCount: counts.movements,
    createdAt: Date.now(),
    osPlatform,
  });

  const stamp = new Date(manifest.createdAt).toISOString().replace(/[:.]/g, '-');
  const storagePath = `${user.id}/${profile.id}/backups/${stamp}.dsbak`;

  const uploadRes = await client.storage.from(BUCKET_NAME).upload(storagePath, payload, {
    contentType: 'application/octet-stream',
    upsert: false,
  });
  if (uploadRes.error) {
    repo.recordBackupLog({
      storagePath,
      sha256Hash: manifest.sha256,
      sizeBytes: payload.byteLength,
      itemCount: counts.items,
      movementCount: counts.movements,
      source: 'cloud',
      status: 'failed',
      errorMessage: uploadRes.error.message,
    });
    throw new Error(uploadRes.error.message);
  }

  const insertRes = await client
    .from('cloud_backups')
    .insert({
      user_id: user.id,
      warehouse_id: profile.id,
      storage_path: storagePath,
      sha256_hash: manifest.sha256,
      size_bytes: payload.byteLength,
      schema_version: 1,
      item_count: counts.items,
      movement_count: counts.movements,
      device_name: osPlatform,
      os_platform: osPlatform,
    })
    .select()
    .single();

  if (insertRes.error) {
    throw new Error(insertRes.error.message);
  }

  repo.recordBackupLog({
    storagePath,
    sha256Hash: manifest.sha256,
    sizeBytes: payload.byteLength,
    itemCount: counts.items,
    movementCount: counts.movements,
    source: 'cloud',
    status: 'ok',
    errorMessage: null,
  });

  // Enforce rolling 30-day retention (best-effort)
  const listRes = await client
    .from('cloud_backups')
    .select('id, storage_path, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (!listRes.error && listRes.data && listRes.data.length > RETENTION_COUNT) {
    const expired = listRes.data.slice(RETENTION_COUNT);
    await client.storage.from(BUCKET_NAME).remove(expired.map((x) => x.storage_path));
    await client.from('cloud_backups').delete().in('id', expired.map((x) => x.id));
  }

  return insertRes.data as CloudBackupRecord;
}

export async function listCloudBackups(): Promise<CloudBackupRecord[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const user = await getCurrentCloudUser();
  if (!user) return [];
  const res = await client
    .from('cloud_backups')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(30);
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as CloudBackupRecord[];
}

export async function restoreCloudBackup(
  record: CloudBackupRecord,
  passphrase: string,
  repo: WarehouseRepository,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase is not configured.');
  const downloadRes = await client.storage.from(BUCKET_NAME).download(record.storage_path);
  if (downloadRes.error || !downloadRes.data) {
    throw new Error(downloadRes.error?.message || 'Failed to download backup file.');
  }
  const payload = new Uint8Array(await downloadRes.data.arrayBuffer());
  const { dbBytes } = await decryptAndVerifyBackup(payload, passphrase);
  await repo.engine.replaceDatabase(dbBytes);
}
